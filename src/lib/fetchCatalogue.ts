import { MARKETS, type MarketId } from "./markets.ts";
import { dropOutliers, toOffer, type ApiProduct } from "./match.ts";
import type { Catalogue, Offer } from "./types.ts";

const BASE = "https://azlabs.ai/api/v1/grocery/search";

type Options = {
  /** Offers to use for an ingredient whose search fails. */
  fallback?: Catalogue;
  /** Extra fetch settings, such as Next's cache lifetime. */
  init?: RequestInit;
  /** Stop starting new searches after this long. */
  budgetMs?: number;
  timeoutMs?: number;
  onFailure?: () => void;
  concurrency?: number;
  /** Only these ingredients. */
  ids?: string[];
};

/**
 * One search per query term (one API credit each). Server-side only.
 * Searches run a few at a time: large bursts of live searches time out.
 */
export async function fetchCatalogue(apiKey: string, marketId: MarketId, options: Options = {}): Promise<Catalogue> {
  const { fallback, init, budgetMs = 5 * 60_000, timeoutMs = 25_000, onFailure, concurrency = 3, ids } = options;
  const market = MARKETS[marketId];
  const offers: Catalogue["offers"] = {};
  const stores = market.stores.map((s) => s.id).join(",");
  const wanted = market.ingredients.filter((item) => !ids || ids.includes(item.id));
  const queue = wanted.flatMap((item) => item.queries.map((query) => ({ item, query })));
  const failed = new Set<string>();
  const deadline = Date.now() + budgetMs;

  async function worker() {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const { item, query } = job;
      const url = `${BASE}?${new URLSearchParams({ q: query, country: market.country, store: stores, ...(market.postcode && { postcode: market.postcode }) })}`;
      try {
        if (Date.now() > deadline) throw new Error("out of time");
        const res = await fetch(url, {
          ...init,
          headers: { Authorization: `Bearer ${apiKey}` },
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { products: ApiProduct[] };
        const byStore = (offers[item.id] ??= {});
        for (const product of data.products) {
          const offer = toOffer(product, item);
          if (!offer) continue;
          const list: Offer[] = (byStore[product.store] ??= []);
          if (!list.some((o) => o.name === offer.name)) list.push(offer);
        }
      } catch (error) {
        failed.add(item.id);
        onFailure?.();
        console.warn(`${marketId} price search failed for ${item.id}:`, (error as Error).message);
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, worker));
  Object.values(offers).forEach(dropOutliers);

  // Without a fallback a partial catalogue would silently distort totals.
  if (!fallback) {
    if (failed.size > 2) throw new Error(`${failed.size} ingredients could not be priced`);
  } else {
    for (const id of failed) if (fallback.offers[id]) offers[id] = fallback.offers[id];
    if (failed.size === wanted.length) return { ...fallback, source: "saved" };
  }
  return { market: marketId, fetchedAt: new Date().toISOString(), source: "live", offers, ...(failed.size && { savedItems: failed.size }) };
}
