import { createDatabaseConnector } from "@aws-amplifygen3/db-js";
import { Pool } from "pg";
import type { Part } from "./live.ts";
import type { MarketId } from "./markets.ts";

/** A live part as stored in Postgres. */
export type CachedPart = Part & { part: number };

let poolPromise: Promise<Pool> | undefined;

/** Server-only connection to the app's Amplify Postgres, through its connector. */
function getPool(): Promise<Pool> {
  poolPromise ??= (async () => {
    const config = await createDatabaseConnector().pgConfig();
    const pool = new Pool({ ...config, max: 2, connectionTimeoutMillis: 4_000, idleTimeoutMillis: 10_000 });
    pool.on("error", (error) => console.warn("price cache connection error:", error.message));
    return pool;
  })();
  return poolPromise.catch((error) => {
    poolPromise = undefined;
    throw error;
  });
}

type Row = { part: number; fetched_at: Date; offers: Part["offers"]; saved_items: number };

const toPart = (row: Row): CachedPart => ({
  part: Number(row.part),
  offers: row.offers,
  fetchedAt: new Date(row.fetched_at).toISOString(),
  source: "live",
  ...(Number(row.saved_items) > 0 && { savedItems: Number(row.saved_items) }),
});

export async function readParts(market: MarketId): Promise<CachedPart[]> {
  const { rows } = await (await getPool()).query<Row>(
    "select part, fetched_at, offers, saved_items from public.price_cache where market = $1 order by part",
    [market],
  );
  return rows.map(toPart);
}

export async function writePart(market: MarketId, part: number, data: Part): Promise<void> {
  await (await getPool()).query(
    `insert into public.price_cache (market, part, fetched_at, offers, saved_items)
     values ($1, $2, $3, $4::jsonb, $5)
     on conflict (market, part) do update
       set fetched_at = excluded.fetched_at, offers = excluded.offers, saved_items = excluded.saved_items`,
    [market, part, data.fetchedAt, JSON.stringify(data.offers), data.savedItems ?? 0],
  );
}

/**
 * Claims the right to refresh one part. Returns null when another server is
 * already refreshing it. If Postgres cannot be reached, returns a no-op lock so
 * a missing cache never stops a refresh.
 */
export async function lockPart(market: MarketId, part: number): Promise<{ release: () => Promise<void> } | null> {
  const key = `basketwise:${market}:${part}`;
  try {
    const client = await (await getPool()).connect();
    try {
      const { rows } = await client.query<{ ok: boolean }>("select pg_try_advisory_lock(hashtext($1)) as ok", [key]);
      if (!rows[0]?.ok) {
        client.release();
        return null;
      }
      return {
        release: async () => {
          try {
            await client.query("select pg_advisory_unlock(hashtext($1))", [key]);
          } catch {
            /* the session ending releases the lock anyway */
          } finally {
            client.release();
          }
        },
      };
    } catch (error) {
      client.release();
      throw error;
    }
  } catch (error) {
    console.warn("price cache lock unavailable:", (error as Error).message);
    return { release: async () => {} };
  }
}
