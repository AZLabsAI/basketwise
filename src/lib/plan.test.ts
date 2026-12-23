import assert from "node:assert/strict";
import { test } from "node:test";
import snapshot from "../data/snapshot.json" with { type: "json" };
import { INGREDIENTS } from "./ingredients.ts";
import { dropOutliers, parseSize, toOffer } from "./match.ts";
import { basket, bestOneShop, bestTwoShops, decodeSettings, encodeSettings, oneShop, planWeek, shoppingList, weekCost } from "./plan.ts";
import { allowed, RECIPES } from "./recipes.ts";
import { STORES, type Catalogue } from "./types.ts";

const catalogue = snapshot as unknown as Catalogue;
const find = (id: string) => INGREDIENTS.find((i) => i.id === id)!;

test("reads pack sizes", () => {
  assert.equal(parseSize("Rice 2kg", "g"), 2000);
  assert.equal(parseSize("Milk 2 L", "ml"), 2000);
  assert.equal(parseSize("Eggs 2 x 18 pk", "each"), 36);
});

test("per-kg meat is priced per kilogram and size ranges are rejected", () => {
  const offer = toOffer({ store: "checkers", name: "Chicken Thighs & Drumsticks Per KG (800g - 1000g)", price: 85 }, find("chicken"));
  assert.equal(offer?.size, 1000);
  assert.equal(toOffer({ store: "checkers", name: "Lean Beef Mince (450g - 650g)", price: 180 }, find("mince")), null);
});

test("implausibly cheap listings are dropped", () => {
  const offer = (price: number) => ({ name: String(price), price, size: 450, url: "" });
  const byStore = { a: [offer(20), offer(120)], b: [offer(140), offer(155)] };
  dropOutliers(byStore);
  assert.deepEqual(byStore.a.map((o) => o.price), [120]);
});

test("every recipe ingredient exists and has a price somewhere", () => {
  for (const r of RECIPES) {
    for (const id of Object.keys(r.per)) {
      assert.ok(find(id), `${r.id} uses unknown ${id}`);
      assert.ok(Object.values(catalogue.offers[id] ?? {}).flat().length, `no price for ${id}`);
    }
  }
});

test("there is enough choice for every diet", () => {
  for (const diet of ["any", "no-red-meat", "vegetarian"] as const) {
    assert.ok(RECIPES.filter((r) => allowed(r, diet)).length >= 9);
  }
});

test("packs round up and the split basket is never dearer than one shop", () => {
  const meals = planWeek(catalogue, 4, 900, "any");
  const list = shoppingList(meals, 4);
  const split = basket(catalogue, list, STORES.map((s) => s.id));
  for (const line of split.lines) assert.ok(line.packs * line.offer.size >= line.needed - 1e-6);
  const single = bestOneShop(oneShop(catalogue, list));
  assert.ok(split.total <= bestTwoShops(catalogue, list).total);
  assert.ok(split.total <= single.total);
});

test("the planner returns seven distinct dinners within budget and diet", () => {
  for (const diet of ["any", "no-red-meat", "vegetarian"] as const) {
    for (let seed = 0; seed < 6; seed++) {
      const meals = planWeek(catalogue, 4, 900, diet, seed);
      assert.equal(new Set(meals).size, 7);
      assert.ok(meals.every((id) => allowed(RECIPES.find((r) => r.id === id)!, diet)));
      assert.ok(weekCost(catalogue, meals, 4) <= 900, `${diet}/${seed} is over budget`);
    }
  }
});

test("share links round-trip and reject junk", () => {
  const settings = { people: 3, budget: 800, diet: "any" as const, meals: planWeek(catalogue, 3, 800, "any"), have: ["oil"] };
  assert.deepEqual(decodeSettings(encodeSettings(settings)), settings);
  assert.equal(decodeSettings("d=any&m=nope"), null);
});
