export const STORES = [
  { id: "pnp", name: "Pick n Pay", short: "PnP", branch: "Claremont" },
  { id: "checkers", name: "Checkers", short: "Checkers", branch: "Sixty60 Rondebosch" },
  { id: "shoprite", name: "Shoprite", short: "Shoprite", branch: "Athlone" },
  { id: "woolworths", name: "Woolworths", short: "Woolies", branch: "Western Cape" },
] as const;

export type StoreId = (typeof STORES)[number]["id"];

export type Offer = {
  name: string;
  /** Shelf price of one pack, in rand. */
  price: number;
  /** Pack size in the ingredient's unit. */
  size: number;
  url: string;
  promo?: string;
};

export type Catalogue = {
  fetchedAt: string;
  /** "live" was fetched by this server; "saved" is the bundled fallback. */
  source: "live" | "saved";
  /** ingredient id -> store id -> matching offers */
  offers: Record<string, Partial<Record<StoreId, Offer[]>>>;
};
