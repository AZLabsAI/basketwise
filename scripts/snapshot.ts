// Saves the fallback prices for each market, and prints the cheapest match per store.
import { writeFileSync } from "node:fs";
import { cachePhotos } from "./photos.ts";
import { fetchCatalogue } from "../src/lib/fetchCatalogue.ts";
import { MARKETS, type MarketId } from "../src/lib/markets.ts";

const key = process.env.AZLABS_API_KEY;
if (!key) throw new Error("Set AZLABS_API_KEY");
const wanted = (process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(MARKETS)) as MarketId[];
for (const id of wanted) {
  const market = MARKETS[id];
  const catalogue = await fetchCatalogue(key, id);
  console.log(`\n######## ${market.label}`);
  for (const item of market.ingredients) {
    console.log(item.id);
    for (const store of market.stores) {
      const best = [...(catalogue.offers[item.id]?.[store.id] ?? [])].sort((a, b) => a.price / a.size - b.price / b.size)[0];
      if (best) console.log(`  ${store.id.replace(/^.._/, "").padEnd(10)} ${best.price} / ${Math.round(best.size)} ${best.name.slice(0, 64)}${best.image ? "" : "  [no image]"}`);
    }
  }
  writeFileSync(new URL(`../src/data/snapshot-${id}.json`, import.meta.url), JSON.stringify(catalogue));
}
await cachePhotos();
