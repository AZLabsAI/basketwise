import type { Ingredient, Unit } from "./ingredients.ts";
import type { Offer } from "./types.ts";

export type ApiProduct = {
  store: string;
  name: string;
  price: number;
  size?: string | null;
  url?: string;
  stockState?: string;
  promotions?: string[];
};

/** Reads a pack size such as "2 x 18-pack", "700 g", "1.5kg" or "2L". */
export function parseSize(text: string, unit: Unit): number | null {
  const pattern =
    unit === "each"
      ? /(?:(\d+)\s*x\s*)?(\d+)[\s-]*(?:pack|pk|'s|s\b|eggs)/i
      : unit === "g"
        ? /(?:(\d+)\s*x\s*)?(\d+(?:\.\d+)?)\s*(kg|g)\b/i
        : /(?:(\d+)\s*x\s*)?(\d+(?:\.\d+)?)\s*(ml|l|lt|litre)s?\b/i;
  const m = pattern.exec(text);
  if (!m) return null;
  const multiple = m[1] ? Number(m[1]) : 1;
  const value = Number(m[2]);
  const scale = /^(kg|l|lt|litre)$/i.test(m[3] ?? "") ? 1000 : 1;
  return multiple * value * scale;
}

/**
 * Drops prices far below what every other listing suggests, which are usually
 * catalogue errors. One wrong R20 pack would otherwise win the whole basket.
 */
export function dropOutliers(byStore: Partial<Record<string, Offer[]>>): void {
  const units = Object.values(byStore).flatMap((list) => (list ?? []).map((o) => o.price / o.size)).sort((a, b) => a - b);
  if (units.length < 4) return;
  const floor = units[Math.floor(units.length / 2)] * 0.4;
  for (const [store, list] of Object.entries(byStore)) byStore[store] = list!.filter((o) => o.price / o.size >= floor);
}

export function toOffer(product: ApiProduct, ingredient: Ingredient): Offer | null {
  const { name } = product;
  if (!ingredient.must.test(name) || ingredient.avoid?.test(name)) return null;
  if (product.stockState === "out_of_stock") return null;
  // "450g - 650g" packs have no fixed size to compare, unless the price is per kg.
  if (/\d\s*(k?g)?\s*-\s*\d+(\.\d+)?\s*k?g\b/i.test(name) && !/per kg/i.test(name)) return null;
  if (!(product.price > 0)) return null;
  // Loose meat and veg marked "per kg" is priced per kilogram, whatever pack weight it shows.
  const perKg = ingredient.unit === "g" && /per kg/i.test(name);
  const size = perKg
    ? 1000
    : parseSize(name, ingredient.unit) ??
    parseSize(product.size ?? "", ingredient.unit) ??
    ingredient.eachSize ??
    null;
  if (size === null || size < ingredient.min || size > ingredient.max) return null;
  return {
    name,
    price: Math.round(product.price * 100) / 100,
    size,
    url: product.url ?? "",
    promo: product.promotions?.find((p) => !/R0\.00/.test(p)),
  };
}
