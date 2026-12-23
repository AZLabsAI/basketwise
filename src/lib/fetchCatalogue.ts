import { INGREDIENTS } from "./ingredients.ts";
import { dropOutliers, toOffer, type ApiProduct } from "./match.ts";
import { STORES, type Catalogue, type StoreId } from "./types.ts";

const BASE = "https://azlabs.ai/api/v1/grocery/search";

/** One search per query term (one API credit each). Server-side only. */
export async function fetchCatalogue(apiKey: string): Promise<Catalogue> {
  const offers: Catalogue["offers"] = {};
  const stores = STORES.map((s) => s.id).join(",");
  const queue = INGREDIENTS.flatMap((item) => item.queries.map((query) => ({ item, query })));
  let failed = 0;

  async function worker() {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const { item, query } = job;
      const url = `${BASE}?${new URLSearchParams({ q: query, country: "ZA", store: stores })}`;
      try {
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${apiKey}` },
          cache: "no-store",
          signal: AbortSignal.timeout(20_000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { products: ApiProduct[] };
        const byStore = (offers[item.id] ??= {});
        for (const product of data.products) {
          const offer = toOffer(product, item);
          if (!offer) continue;
          const list = (byStore[product.store as StoreId] ??= []);
          if (!list.some((o) => o.name === offer.name)) list.push(offer);
        }
      } catch (error) {
        failed += 1;
        console.warn(`price search failed for ${item.id}:`, (error as Error).message);
      }
    }
  }

  await Promise.all(Array.from({ length: 6 }, worker));
  // A partial catalogue would silently distort totals, so fail and use the saved one.
  if (failed > 2) throw new Error(`${failed} price searches failed`);
  Object.values(offers).forEach(dropOutliers);
  return { fetchedAt: new Date().toISOString(), source: "live", offers };
}
