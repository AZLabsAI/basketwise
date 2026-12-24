import type { Catalogue } from "./types.ts";

/** Live prices are fetched in this many parts, one after another. */
export const PARTS = 3;

/** Live prices are reused for this long before a fresh set is fetched. */
export const FRESH_MS = 6 * 60 * 60 * 1000;

export type Part = Pick<Catalogue, "offers" | "fetchedAt" | "source" | "savedItems">;

export const partIds = (ids: string[], part: number) => ids.filter((_, i) => i % PARTS === part);

/**
 * Lays live parts over the saved prices. A part that did not arrive, or had
 * nothing live, leaves its ingredients on saved prices and is counted as such.
 */
export function mergeParts(saved: Catalogue, ids: string[], parts: (Part | null)[]): Catalogue {
  const offers = { ...saved.offers };
  let savedItems = 0;
  let fetchedAt: string | undefined;
  parts.forEach((part, index) => {
    if (part?.source !== "live") {
      savedItems += partIds(ids, index).length;
      return;
    }
    Object.assign(offers, part.offers);
    savedItems += part.savedItems ?? 0;
    // Report the oldest, so the time shown never overstates how fresh prices are.
    if (!fetchedAt || part.fetchedAt < fetchedAt) fetchedAt = part.fetchedAt;
  });
  if (!fetchedAt) return saved;
  return { market: saved.market, source: "live", fetchedAt, offers, ...(savedItems && { savedItems }) };
}
