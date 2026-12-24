import type { MarketId } from "./markets.ts";

export type StoreId = string;

export type Offer = {
  name: string;
  /** Shelf price of one pack, in the market's currency. */
  price: number;
  /** Pack size in the ingredient's unit. */
  size: number;
  url: string;
  image?: string;
  promo?: string;
  /** Set when the shelf price is per lb or per kg rather than for a fixed pack. */
  byWeight?: "lb" | "kg";
};

export type Catalogue = {
  market: MarketId;
  fetchedAt: string;
  /** "live" was fetched by this server; "saved" is the bundled fallback. */
  source: "live" | "saved";
  /** Ingredients still on saved prices because their search failed. */
  savedItems?: number;
  /** ingredient id -> store id -> matching offers */
  offers: Record<string, Partial<Record<StoreId, Offer[]>>>;
};
