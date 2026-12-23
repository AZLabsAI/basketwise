// Saves a price snapshot used as the fallback, and prints the cheapest match per store.
import { writeFileSync } from "node:fs";
import { fetchCatalogue } from "../src/lib/fetchCatalogue.ts";
import { INGREDIENTS } from "../src/lib/ingredients.ts";
import { STORES } from "../src/lib/types.ts";

const key = process.env.AZLABS_API_KEY;
if (!key) throw new Error("Set AZLABS_API_KEY");
const catalogue = await fetchCatalogue(key);
for (const item of INGREDIENTS) {
  console.log(`\n${item.id}`);
  for (const store of STORES) {
    const best = [...(catalogue.offers[item.id]?.[store.id] ?? [])].sort((a, b) => a.price / a.size - b.price / b.size)[0];
    console.log(`  ${store.id.padEnd(10)} ${best ? `R${best.price} ${best.size} ${best.name}` : "-"}`);
  }
}
writeFileSync(new URL("../src/data/snapshot.json", import.meta.url), JSON.stringify(catalogue));
