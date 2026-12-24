import { getPart } from "@/lib/catalogue";
import { FRESH_MS, partIds, PARTS, type Part } from "@/lib/live";
import { MARKETS, type MarketId } from "@/lib/markets";
import { lockPart, readParts, writePart, type CachedPart } from "@/lib/priceCache";
import { savedCatalogue } from "@/lib/saved";
import type { Catalogue } from "@/lib/types";

/**
 * A third of one market's live prices. Answers from the shared Postgres cache
 * for six hours; only when that part is missing or stale does it refresh from
 * the price API, and only one server refreshes a given part at a time.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ market: string; part: string }> }) {
  const { market, part } = await params;
  const index = Number(part);
  if (!Object.hasOwn(MARKETS, market) || !/^\d$/.test(part) || index >= PARTS) {
    return Response.json({ error: "not found" }, { status: 404 });
  }
  const id = market as MarketId;
  const ttl = (cached: Part) => Math.max(0, FRESH_MS - (Date.now() - Date.parse(cached.fetchedAt)));
  const reply = (body: Catalogue | CachedPart, maxAge: number) =>
    Response.json(body, { headers: { "Cache-Control": `public, max-age=0, s-maxage=${maxAge}, stale-while-revalidate=21600` } });

  let cached: CachedPart | undefined;
  try {
    cached = (await readParts(id)).find((row) => row.part === index);
  } catch (error) {
    console.warn("price cache read failed:", (error as Error).message);
  }
  if (cached && ttl(cached) > 0) return reply(cached, Math.max(1, Math.floor(ttl(cached) / 1000)));

  const lock = await lockPart(id, index);
  if (!lock) return reply(cached ?? savedPart(id, index), 30);
  try {
    // Another server may have finished refreshing while we waited for the lock.
    try {
      cached = (await readParts(id)).find((row) => row.part === index) ?? cached;
    } catch {
      /* keep what we had */
    }
    if (cached && ttl(cached) > 0) return reply(cached, Math.max(1, Math.floor(ttl(cached) / 1000)));

    const { catalogue, complete } = await getPart(id, index);
    if (catalogue.source === "live") {
      try {
        await writePart(id, index, catalogue);
      } catch (error) {
        console.warn("price cache write failed:", (error as Error).message);
      }
      return reply(catalogue, complete ? 21600 : 60);
    }
    // The live search failed. Keep the last live prices if we have them.
    return reply(cached ?? catalogue, 60);
  } finally {
    await lock.release();
  }
}

function savedPart(market: MarketId, index: number): Catalogue {
  const saved = savedCatalogue(market);
  const ids = partIds(MARKETS[market].ingredients.map((i) => i.id), index);
  return { ...saved, offers: Object.fromEntries(ids.map((id) => [id, saved.offers[id] ?? {}])) };
}
