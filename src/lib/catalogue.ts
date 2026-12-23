import { unstable_cache } from "next/cache";
import snapshot from "@/data/snapshot.json";
import { fetchCatalogue } from "./fetchCatalogue";
import type { Catalogue } from "./types";

// Errors are not cached, so a failed refresh is retried on the next page render.
const cached = unstable_cache(
  async () => {
    const key = process.env.AZLABS_API_KEY;
    if (!key) throw new Error("AZLABS_API_KEY is not set");
    return fetchCatalogue(key);
  },
  ["catalogue-v2"],
  { revalidate: 6 * 60 * 60 },
);

/** Live prices, refreshed at most every six hours, with a bundled fallback. */
export async function getCatalogue(): Promise<Catalogue> {
  try {
    return await cached();
  } catch (error) {
    console.warn("using saved prices:", (error as Error).message);
    return { ...(snapshot as unknown as Catalogue), source: "saved" };
  }
}
