import { fetchCatalogue } from "./fetchCatalogue";
import type { MarketId } from "./markets";
import { savedCatalogue } from "./saved";
import type { Catalogue } from "./types";

/**
 * Live prices, with saved ones for anything that fails. Each successful search
 * is cached for six hours, so visitor traffic does not use API quota, and a
 * slow refresh fills in over the next requests without repeating the rest.
 */
export async function getCatalogue(market: MarketId): Promise<{ catalogue: Catalogue; complete: boolean }> {
  const fallback = savedCatalogue(market);
  const key = process.env.AZLABS_API_KEY;
  if (!key) return { catalogue: fallback, complete: false };
  let failures = 0;
  const catalogue = await fetchCatalogue(key, market, {
    fallback,
    init: { next: { revalidate: 6 * 60 * 60 } },
    // Stays well inside the hosting gateway's time limit.
    budgetMs: 12_000,
    timeoutMs: 8_000,
    concurrency: 6,
    onFailure: () => failures++,
  });
  return { catalogue, complete: failures === 0 };
}
