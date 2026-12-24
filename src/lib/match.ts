import type { Ingredient, Unit } from "./ingredients.ts";
import type { Offer } from "./types.ts";

export type ApiProduct = {
  store: string;
  name: string;
  price: number;
  size?: string | null;
  unitPrice?: { value: number; per: string } | null;
  imageUrl?: string | null;
  url?: string;
  stockState?: string;
  promotions?: string[];
};

// Grams or millilitres per written unit.
const POUND_GRAMS = 453.6;
const KILO_GRAMS = 1000;
const WEIGHT: Record<string, number> = { kg: 1000, g: 1, lb: POUND_GRAMS, lbs: POUND_GRAMS, oz: 28.35 };
const VOLUME: Record<string, number> = { l: 1000, lt: 1000, litre: 1000, litres: 1000, ml: 1, "fl oz": 29.57, gal: 3785, gallon: 3785, pt: 473, pint: 568, pints: 568, qt: 946, oz: 29.57 };

/** Reads a pack size such as "2 x 18-pack", "700 g", "1.5kg", "48 fl oz" or "4 pints". */
export function parseSize(text: string, unit: Unit): number | null {
  if (unit === "each") {
    if (/\bdozen\b|\b1\s*dz\b/i.test(text)) return 12;
    const dozens = /(\d+(?:\.\d+)?)\s*(?:dz|dozen)\b/i.exec(text);
    if (dozens) return Math.round(Number(dozens[1]) * 12);
    const m = /(?:(\d+)\s*x\s*)?(\d+)[\s-]*(?:pack|pk|ct\b|count|'s|s\b|(?:large |medium |free range )?eggs)/i.exec(text);
    return m ? (m[1] ? Number(m[1]) : 1) * Number(m[2]) : null;
  }
  const scale = unit === "g" ? WEIGHT : VOLUME;
  const names = Object.keys(scale).sort((a, b) => b.length - a.length).join("|");
  const m = new RegExp(`(?:(\\d+)\\s*x\\s*)?(\\d+(?:\\.\\d+)?)[\\s-]*(${names})\\b`, "i").exec(text);
  if (!m) return null;
  return (m[1] ? Number(m[1]) : 1) * Number(m[2]) * scale[m[3].toLowerCase()];
}

export type WeightUnit = "lb" | "kg";

/** The weight unit when a product is sold at a price per lb or per kg. */
export function byWeightUnit(name: string, size?: string | null): WeightUnit | undefined {
  if (/\bper\s*kg\b|\/\s*kg\b/i.test(name)) return "kg";
  if (/\bper\s*lb\b|\/\s*lb\b/i.test(name)) return "lb";
  if (size && /^kg$/i.test(size)) return "kg";
  if (size && /^lb$/i.test(size)) return "lb";
  return undefined;
}

/** The pack size implied by the retailer's own unit price. */
function sizeFromUnitPrice({ price, unitPrice }: ApiProduct, unit: Unit): number | null {
  if (!unitPrice?.value || unit === "each") return null;
  const per = /^(\d+)?\s*(g|ml|kg|l)$/i.exec(unitPrice.per);
  if (!per || /^(g|kg)$/i.test(per[2]) !== (unit === "g")) return null;
  const amount = Number(per[1] ?? 1) * (/^(kg|l)$/i.test(per[2]) ? 1000 : 1);
  return Math.round((price / unitPrice.value) * amount);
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
  const { unit } = ingredient;
  if (!ingredient.must.test(name) || ingredient.avoid?.test(name)) return null;
  if (product.stockState === "out_of_stock") return null;
  // A per-pound price says nothing about the price of one whole item.
  if (unit === "each" && /^lb$/i.test(product.size ?? "")) return null;
  if (!(product.price > 0)) return null;

  const perKg = unit === "g" && /\bper\s*kg\b/i.test(name);
  // "1.4-2.2lbs" and "450g - 650g" packs have no fixed size.
  const range = /\d\s*(k?g|lbs?|oz)?\s*-\s*\d+(\.\d+)?\s*(k?g|lbs?|oz)\b/i.test(name);
  if (range && !perKg && !/lbs?\b|oz\b/i.test(name)) return null;
  // Sold by weight: the size is just "lb".
  const perPound = unit === "g" && /^lb$/i.test(product.size ?? "");
  const byWeight = unit === "g" ? byWeightUnit(name, product.size) : undefined;
  const size = perKg
    ? KILO_GRAMS
    : perPound
      ? POUND_GRAMS
      : range
        ? sizeFromUnitPrice(product, unit)
        : parseSize(name, unit) ?? parseSize(product.size ?? "", unit) ?? ingredient.eachSize ?? sizeFromUnitPrice(product, unit);
  if (size === null || size < ingredient.min || size > ingredient.max) return null;
  return {
    name,
    price: Math.round(product.price * 100) / 100,
    size,
    url: product.url ?? "",
    image: product.imageUrl?.startsWith("https://") ? product.imageUrl : undefined,
    promo: product.promotions?.find((p) => !/R0\.00/.test(p)),
    ...(byWeight && { byWeight }),
  };
}
