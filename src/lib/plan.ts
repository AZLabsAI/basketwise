import { ALL_INGREDIENTS, type Ingredient } from "./ingredients.ts";
import { MARKETS, type MarketId } from "./markets.ts";
import { allowed, RECIPES, type Diet, type Recipe } from "./recipes.ts";
import { type Catalogue, type Offer, type StoreId } from "./types.ts";

export type Settings = { market: MarketId; people: number; budget: number; diet: Diet; meals: string[]; have: string[] };

export type Line = {
  ingredient: Ingredient;
  store: StoreId;
  offer: Offer;
  packs: number;
  cost: number;
  needed: number;
  /** Rand value of what is left in the cupboard afterwards. */
  leftover: number;
};

export type Basket = { lines: Line[]; unpriced: Ingredient[]; total: number; stores: StoreId[] };

export type ShopOption = Basket & { store: StoreId; missing: number };

const byId = new Map(RECIPES.map((r) => [r.id, r]));
export const recipe = (id: string): Recipe | undefined => byId.get(id);
const storeIds = (catalogue: Catalogue) => MARKETS[catalogue.market].stores.map((s) => s.id);

/** Recipes whose every ingredient has a price in this market. */
export function available(catalogue: Catalogue, diet: Diet): Recipe[] {
  return RECIPES.filter((r) => allowed(r, diet) && Object.keys(r.per).every((id) => Object.values(catalogue.offers[id] ?? {}).some((list) => list?.length)));
}

const cents = (n: number) => Math.round(n * 100) / 100;

export function shoppingList(meals: string[], people: number, have: string[] = []): Map<string, number> {
  const list = new Map<string, number>();
  for (const id of meals) {
    for (const [ingredient, amount] of Object.entries(recipe(id)?.per ?? {})) {
      if (have.includes(ingredient)) continue;
      list.set(ingredient, (list.get(ingredient) ?? 0) + amount * people);
    }
  }
  return list;
}

/** The cheapest way to buy at least `needed` of an ingredient at the given shops. */
function cheapest(catalogue: Catalogue, ingredient: Ingredient, needed: number, stores: StoreId[]): Line | null {
  let best: Line | null = null;
  for (const store of stores) {
    for (const offer of catalogue.offers[ingredient.id]?.[store] ?? []) {
      // The tiny allowance stops 0.999999 packs of rounding noise buying a second one.
      const packs = Math.max(1, Math.ceil(needed / offer.size - 1e-9));
      const cost = cents(packs * offer.price);
      if (!best || cost < best.cost) {
        const leftover = cents(cost * (1 - needed / (packs * offer.size)));
        best = { ingredient, store, offer, packs, cost, needed, leftover };
      }
    }
  }
  return best;
}

export function basket(catalogue: Catalogue, list: Map<string, number>, stores: StoreId[]): Basket {
  const lines: Line[] = [];
  const unpriced: Ingredient[] = [];
  for (const ingredient of MARKETS[catalogue.market].ingredients) {
    const needed = list.get(ingredient.id);
    if (!needed) continue;
    const line = cheapest(catalogue, ingredient, needed, stores);
    if (line) lines.push(line);
    else unpriced.push(ingredient);
  }
  const used = storeIds(catalogue).filter((id) => lines.some((l) => l.store === id));
  return { lines, unpriced, total: cents(lines.reduce((sum, l) => sum + l.cost, 0)), stores: used };
}

/** One main shop, buying anything it lacks at the cheapest other shop. */
export function oneShop(catalogue: Catalogue, list: Map<string, number>): ShopOption[] {
  const all = storeIds(catalogue);
  return all.map((store) => {
    const own = basket(catalogue, list, [store]);
    const lacking = new Map(own.unpriced.map((i) => [i.id, list.get(i.id)!]));
    const rest = basket(catalogue, lacking, all);
    const lines = [...own.lines, ...rest.lines];
    return {
      store,
      missing: rest.lines.length,
      lines,
      unpriced: rest.unpriced,
      total: cents(own.total + rest.total),
      stores: all.filter((id) => lines.some((l) => l.store === id)),
    };
  }).sort((a, b) => a.total - b.total);
}

/** The shop we would send someone to if they will only visit one. */
export function bestOneShop(options: ShopOption[]): ShopOption {
  const fewest = Math.min(...options.map((o) => o.missing));
  return options.find((o) => o.missing <= fewest + 1)!;
}

export function bestTwoShops(catalogue: Catalogue, list: Map<string, number>): Basket {
  const all = storeIds(catalogue);
  const pairs = all.flatMap((a, i) => all.slice(i + 1).map((b) => basket(catalogue, list, [a, b])));
  return pairs.sort((a, b) => a.unpriced.length - b.unpriced.length || a.total - b.total)[0];
}

/** The week's price at the best two shops: what the planner budgets and compares with. */
export function weekCost(catalogue: Catalogue, meals: string[], people: number, have: string[] = []): number {
  return bestTwoShops(catalogue, shoppingList(meals, people, have)).total;
}

/** Picks seven varied dinners, then swaps out the dearest until the week fits the budget. */
export function planWeek(catalogue: Catalogue, people: number, budget: number, diet: Diet, seed = 0, have: string[] = []): string[] {
  const pool = available(catalogue, diet).map((r) => r.id);
  if (pool.length < 7) return Array.from({ length: 7 }, (_, i) => pool[i % Math.max(pool.length, 1)] ?? RECIPES[0].id);
  // A step that shares no factor with the pool size visits every recipe once.
  const step = [7, 5, 11, 3, 1].find((s) => gcd(s, pool.length) === 1)!;
  const meals = Array.from({ length: 7 }, (_, i) => pool[(seed * 3 + i * step) % pool.length]);
  let cost = weekCost(catalogue, meals, people, have);
  for (let round = 0; round < 20 && cost > budget; round++) {
    let best: { slot: number; id: string; cost: number } | null = null;
    for (let slot = 0; slot < meals.length; slot++) {
      for (const id of pool) {
        if (meals.includes(id)) continue;
        const next = weekCost(catalogue, meals.with(slot, id), people, have);
        if (next < (best?.cost ?? cost)) best = { slot, id, cost: next };
      }
    }
    if (!best) break;
    meals[best.slot] = best.id;
    cost = best.cost;
  }
  return meals;
}

export type Swap = { slot: number; from: Recipe; to: Recipe; saving: number };

/** The most worthwhile single swaps for the current week. */
export function swaps(catalogue: Catalogue, s: Settings, limit = 3): Swap[] {
  const current = weekCost(catalogue, s.meals, s.people, s.have);
  const found: Swap[] = [];
  s.meals.forEach((from, slot) => {
    let best: Swap | null = null;
    for (const to of available(catalogue, s.diet)) {
      if (s.meals.includes(to.id)) continue;
      const saving = cents(current - weekCost(catalogue, s.meals.with(slot, to.id), s.people, s.have));
      if (saving >= 5 && saving > (best?.saving ?? 0)) best = { slot, from: recipe(from)!, to, saving };
    }
    if (best) found.push(best);
  });
  const used = new Set<string>();
  return found
    .sort((a, b) => b.saving - a.saving)
    .filter((swap) => !used.has(swap.to.id) && used.add(swap.to.id))
    .slice(0, limit);
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

export function encodeSettings(s: Settings): string {
  const params = new URLSearchParams({ c: s.market, n: String(s.people), b: String(s.budget), d: s.diet, m: s.meals.join(",") });
  if (s.have.length) params.set("have", s.have.join(","));
  return params.toString();
}

/** Reads settings from a shared link or a saved row, discarding anything unexpected. */
export function decodeSettings(query: string): Settings | null {
  const p = new URLSearchParams(query);
  const diet = p.get("d") as Diet;
  const meals = (p.get("m") ?? "").split(",").filter((id) => byId.has(id));
  const market = (p.get("c") ?? "za") as MarketId;
  if (!Object.hasOwn(MARKETS, market)) return null;
  if (!["any", "no-red-meat", "vegetarian"].includes(diet) || meals.length !== 7) return null;
  return {
    market,
    diet,
    meals,
    people: clamp(Number(p.get("n")), 1, 12, 4),
    budget: clamp(Number(p.get("b")), MARKETS[market].budget.min, MARKETS[market].budget.max, MARKETS[market].budget.start),
    have: (p.get("have") ?? "").split(",").filter((id) => ALL_INGREDIENTS.some((i) => i.id === id)),
  };
}

export const clamp = (value: number, min: number, max: number, fallback: number) =>
  Number.isFinite(value) && value > 0 ? Math.min(max, Math.max(min, Math.round(value))) : fallback;
