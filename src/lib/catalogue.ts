import { fetchCatalogue } from "./fetchCatalogue";
import { partIds } from "./live";
import { MARKETS, type MarketId } from "./markets";
import { savedCatalogue } from "./saved";
import type { Catalogue } from "./types";

/**
 * Live prices for one part of a market, with saved ones for anything that fails.
 * Kept small: the price API slows down and errors under many searches at once.
 */
export async function getPart(market: MarketId, part: number): Promise<{ catalogue: Catalogue; complete: boolean }> {
  const ids = partIds(MARKETS[market].ingredients.map((i) => i.id), part);
  const fallback = savedCatalogue(market);
  const only = { ...fallback, offers: Object.fromEntries(ids.map((id) => [id, fallback.offers[id] ?? {}])) };
  const key = process.env.AZLABS_API_KEY;
  if (!key) return { catalogue: only, complete: false };
  let failures = 0;
  const catalogue = await fetchCatalogue(key, market, {
    ids,
    fallback: only,
    init: { next: { revalidate: 6 * 60 * 60 } },
    // Stays well inside the hosting gateway's time limit.
    budgetMs: 12_000,
    timeoutMs: 10_000,
    concurrency: 3,
    onFailure: () => failures++,
  });
  return { catalogue, complete: failures === 0 };
}
