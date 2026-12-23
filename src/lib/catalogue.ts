import gb from "@/data/snapshot-gb.json";
import us from "@/data/snapshot-us.json";
import za from "@/data/snapshot-za.json";
import { fetchCatalogue } from "./fetchCatalogue";
import type { MarketId } from "./markets";
import type { Catalogue } from "./types";

const saved = { us, gb, za } as unknown as Record<MarketId, Catalogue>;

/**
 * Live prices with a bundled fallback. Each successful search is cached for six
 * hours on its own, so a slow refresh fills in over the next one.
 */
export async function getCatalogue(market: MarketId): Promise<Catalogue> {
  const fallback = { ...saved[market], source: "saved" as const };
  const key = process.env.AZLABS_API_KEY;
  if (!key) return fallback;
  return fetchCatalogue(key, market, {
    fallback,
    init: { next: { revalidate: 6 * 60 * 60 } },
    budgetMs: 25_000,
    timeoutMs: 15_000,
  });
}
