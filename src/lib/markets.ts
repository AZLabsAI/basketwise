import { INGREDIENTS_BY_MARKET, type Ingredient } from "./ingredients.ts";

export type MarketId = "us" | "gb" | "za";

export type Store = { id: string; name: string; logo: string; wordmark?: boolean };

export type Market = {
  id: MarketId;
  /** URL path of this market's page. */
  path: string;
  label: string;
  country: "US" | "GB" | "ZA";
  currency: "USD" | "GBP" | "ZAR";
  locale: string;
  timeZone: string;
  postcode?: string;
  stores: Store[];
  ingredients: Ingredient[];
  people: number;
  budget: { start: number; min: number; max: number; step: number };
  intro: string;
  where: string;
  /** Local words for the recipes, applied to names and instructions. */
  words: [RegExp, string][];
};

export const MARKETS: Record<MarketId, Market> = {
  us: {
    id: "us", path: "/", label: "United States", country: "US", currency: "USD", locale: "en-US",
    timeZone: "America/Los_Angeles", postcode: "98101",
    stores: [{ id: "us_target", name: "Target", logo: "/stores/target.png" }, { id: "us_wholefoods", name: "Whole Foods", logo: "/stores/wholefoods.png" }],
    ingredients: INGREDIENTS_BY_MARKET.us,
    people: 4, budget: { start: 100, min: 20, max: 300, step: 5 },
    intro: "Real shelf prices from Target and Whole Foods in Seattle.",
    where: "Reference prices for Target and Whole Foods Market near ZIP 98101, Seattle.",
    words: [[/\bpap\b/g, "polenta"], [/Pilchard/g, "Tuna"], [/pilchards/g, "tuna"], [/pilchard/g, "tuna"], [/Hake/g, "Cod"], [/hake/g, "cod"], [/200°C/g, "400°F"], [/soya/g, "plant-based ground"], [/Soya mince/g, "Plant-based"], [/Sugar bean/g, "Pinto bean"], [/Savoury/g, "Savory"]],
  },
  gb: {
    id: "gb", path: "/uk", label: "United Kingdom", country: "GB", currency: "GBP", locale: "en-GB",
    timeZone: "Europe/London",
    stores: [{ id: "gb_tesco", name: "Tesco", logo: "/stores/tesco.png" }, { id: "gb_asda", name: "Asda", logo: "/stores/asda.png" }, { id: "gb_aldi", name: "ALDI", logo: "/stores/aldi.png" }, { id: "gb_morrisons", name: "Morrisons", logo: "/stores/morrisons.png" }],
    ingredients: INGREDIENTS_BY_MARKET.gb,
    people: 4, budget: { start: 40, min: 10, max: 160, step: 5 },
    intro: "Real shelf prices from Tesco, Asda, ALDI and Morrisons.",
    where: "National online prices from Tesco, Asda, ALDI and Morrisons; your local store may differ.",
    words: [[/\bpap\b/g, "polenta"], [/Pilchard/g, "Tuna"], [/pilchards/g, "tuna"], [/pilchard/g, "tuna"], [/Hake/g, "White fish"], [/hake/g, "white fish"], [/soya/g, "meat-free"], [/Soya mince/g, "Meat-free mince"], [/Sugar bean/g, "Kidney bean"]],
  },
  za: {
    id: "za", path: "/za", label: "South Africa", country: "ZA", currency: "ZAR", locale: "en-ZA",
    timeZone: "Africa/Johannesburg",
    stores: [{ id: "pnp", name: "Pick n Pay", logo: "/stores/pnp.png", wordmark: true }, { id: "checkers", name: "Checkers", logo: "/stores/checkers.png", wordmark: true }, { id: "shoprite", name: "Shoprite", logo: "/stores/shoprite.png", wordmark: true }, { id: "woolworths", name: "Woolworths", logo: "/stores/woolworths.png", wordmark: true }],
    ingredients: INGREDIENTS_BY_MARKET.za,
    people: 4, budget: { start: 900, min: 150, max: 3000, step: 50 },
    intro: "Real shelf prices from Pick n Pay, Checkers, Shoprite and Woolworths in Cape Town.",
    where: "Reference prices from Pick n Pay Claremont, Checkers Sixty60 Rondebosch, Shoprite Athlone and Woolworths Western Cape.",
    words: [],
  },
};

export const localise = (text: string, market: Market) => market.words.reduce((out, [from, to]) => out.replace(from, to), text);
export const findStore = (market: Market, id: string) => market.stores.find((s) => s.id === id);
export const storeName = (market: Market, id: string) => findStore(market, id)?.name ?? id;
