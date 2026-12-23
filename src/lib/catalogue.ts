import gb from "@/data/snapshot-gb.json";
import us from "@/data/snapshot-us.json";
import za from "@/data/snapshot-za.json";
import { fetchCatalogue } from "./fetchCatalogue";
import type { MarketId } from "./markets";
import type { Catalogue } from "./types";

const saved = { us, gb, za } as unknown as Record<MarketId, Catalogue>;

/**
 * Live prices with a bundled fallback. Each successful search is cached for six
 * hours on its own, and pages rebuild every 15 minutes, so anything a slow
 * refresh missed fills in on the next one without repeating the rest.
 */
export async function getCatalogue(market: MarketId): Promise<Catalogue> {
  const fallback = { ...saved[market], source: "saved" as const };
  const key = process.env.AZLABS_API_KEY;
  if (!key) return fallback;
  return fetchCatalogue(key, market, {
    fallback,
    init: { next: { revalidate: 6 * 60 * 60 } },
    // A build can wait; a visitor-triggered refresh must be quick.
    budgetMs: process.env.NEXT_PHASE === "phase-production-build" ? 150_000 : 25_000,
    timeoutMs: 20_000,
  });
}
