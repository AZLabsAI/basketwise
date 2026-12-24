import { FRESH_MS, mergeParts, PARTS } from "./live.ts";
import { MARKETS, type MarketId } from "./markets.ts";
import { readParts } from "./priceCache.ts";
import type { Catalogue } from "./types.ts";

/**
 * The best prices we already hold for a page render: the shared Postgres cache
 * laid over the bundled snapshots. Never calls the price API, so rendering stays
 * fast; if the cache is empty or unreachable the saved prices are used.
 */
export async function displayCatalogue(market: MarketId, saved: Catalogue): Promise<{ catalogue: Catalogue; fresh: boolean }> {
  let rows;
  try {
    rows = await readParts(market);
  } catch {
    return { catalogue: saved, fresh: false };
  }
  if (rows.length === 0) return { catalogue: saved, fresh: false };
  const ids = MARKETS[market].ingredients.map((i) => i.id);
  const catalogue = mergeParts(saved, ids, Array.from({ length: PARTS }, (_, i) => rows.find((row) => row.part === i) ?? null));
  const fresh = catalogue.source === "live" && Date.now() - Date.parse(catalogue.fetchedAt) < FRESH_MS;
  return { catalogue, fresh };
}
