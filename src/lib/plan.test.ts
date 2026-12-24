import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import gb from "../data/snapshot-gb.json" with { type: "json" };
import us from "../data/snapshot-us.json" with { type: "json" };
import za from "../data/snapshot-za.json" with { type: "json" };
import { INGREDIENTS_BY_MARKET } from "./ingredients.ts";
import { mergeParts, partIds, PARTS } from "./live.ts";
import { MARKETS, type MarketId } from "./markets.ts";
import { dropOutliers, parseSize, toOffer } from "./match.ts";
import { localPhoto } from "./photos.ts";
import { available, basket, bestOneShop, bestTwoShops, decodeSettings, encodeSettings, oneShop, planWeek, shoppingList, weekCost } from "./plan.ts";
import { allowed, RECIPES } from "./recipes.ts";
import type { Catalogue } from "./types.ts";

const catalogues = { us, gb, za } as unknown as Record<MarketId, Catalogue>;
const find = (market: MarketId, id: string) => INGREDIENTS_BY_MARKET[market].find((i) => i.id === id)!;

test("reads metric, US and count pack sizes", () => {
  assert.equal(parseSize("Rice 2kg", "g"), 2000);
  assert.equal(parseSize("Milk 2 L", "ml"), 2000);
  assert.equal(parseSize("Eggs 2 x 18 pk", "each"), 36);
  assert.equal(parseSize("Whole Milk - 1gal", "ml"), 3785);
  assert.equal(parseSize("Milk 4 Pints", "ml"), 2272);
  assert.equal(Math.round(parseSize("Spaghetti - 16oz", "g")!), 454);
  assert.equal(Math.round(parseSize("Vegetable Oil - 48 fl oz", "ml")!), 1419);
  assert.equal(parseSize("Large Eggs - 12ct/ 1dz", "each"), 12);
});

test("meat priced by weight uses the weight it is priced by", () => {
  const perKg = toOffer({ store: "checkers", name: "Chicken Thighs & Drumsticks Per KG (800g - 1000g)", price: 85 }, find("za", "chicken"));
  assert.equal(perKg?.size, 1000);
  assert.equal(perKg?.byWeight, "kg");
  const perLb = toOffer({ store: "us_wholefoods", name: "Chicken Drumsticks", price: 3.99, size: "lb" }, find("us", "chicken"));
  assert.equal(perLb?.size, 453.6);
  assert.equal(perLb?.byWeight, "lb");
  const namedPerLb = toOffer({ store: "us_target", name: "Fresh Chicken Drumsticks - 1.4-2.2lbs - price per lb", price: 2.49, size: "lb" }, find("us", "chicken"));
  assert.equal(namedPerLb?.byWeight, "lb");
  const packed = toOffer({ store: "us_wholefoods", name: "Chicken Drumsticks 1 lb", price: 3.99 }, find("us", "chicken"));
  assert.equal(packed?.byWeight, undefined);
  assert.equal(toOffer({ store: "checkers", name: "Lean Beef Mince (450g - 650g)", price: 180 }, find("za", "mince")), null);
});

test("wrong products and variants never get into a basket", () => {
  const usBeans = find("us", "bakedbeans");
  assert.equal(toOffer({ store: "us_target", name: "Baked Beans with Sausage - 28oz", price: 3 }, usBeans), null);
  assert.ok(toOffer({ store: "us_target", name: "Original Baked Beans - 28oz", price: 3 }, usBeans));
  for (const market of ["za", "gb"] as const) {
    const mince = find(market, "mince");
    assert.equal(toOffer({ store: "shop", name: "Lean Mince 500g", price: 90 }, mince), null);
    assert.ok(toOffer({ store: "shop", name: "Lean Beef Mince 500g", price: 90 }, mince));
  }
});

test("implausibly cheap listings are dropped", () => {
  const offer = (price: number) => ({ name: String(price), price, size: 450, url: "" });
  const byStore = { a: [offer(20), offer(120)], b: [offer(140), offer(155)] };
  dropOutliers(byStore);
  assert.deepEqual(byStore.a.map((o) => o.price), [120]);
});

for (const market of Object.values(MARKETS)) {
  const catalogue = catalogues[market.id];
  const stores = market.stores.map((s) => s.id);

  test(`${market.id}: nearly every listing has a photo`, () => {
    const offers = Object.values(catalogue.offers).flatMap((byStore) => Object.values(byStore).flat());
    assert.ok(offers.filter((o) => o?.image).length / offers.length > 0.9);
  });

  test(`${market.id}: every diet has at least seven dinners`, () => {
    for (const diet of ["any", "no-red-meat", "vegetarian"] as const) {
      assert.ok(available(catalogue, diet).length >= 7, `${diet}: ${available(catalogue, diet).length}`);
    }
  });

  test(`${market.id}: seven distinct dinners, within budget and diet, priced consistently`, () => {
    for (const diet of ["any", "no-red-meat", "vegetarian"] as const) {
      for (let seed = 0; seed < 4; seed++) {
        const meals = planWeek(catalogue, 4, market.budget.start, diet, seed);
        assert.equal(new Set(meals).size, 7);
        assert.ok(meals.every((id) => allowed(RECIPES.find((r) => r.id === id)!, diet)));
        const list = shoppingList(meals, 4);
        const split = basket(catalogue, list, stores);
        assert.equal(split.unpriced.length, 0);
        for (const line of split.lines) assert.ok(line.packs * line.offer.size >= line.needed - 1e-6);
        assert.ok(split.total <= bestTwoShops(catalogue, list).total);
        assert.ok(split.total <= bestOneShop(oneShop(catalogue, list)).total);
        assert.ok(weekCost(catalogue, meals, 4) <= market.budget.start, `${diet}/${seed} costs ${weekCost(catalogue, meals, 4)}`);
      }
    }
  });
}

test("share links round-trip and reject junk", () => {
  const settings = { market: "us" as const, people: 3, budget: 90, diet: "any" as const, meals: planWeek(catalogues.us, 3, 90, "any"), have: ["oil"] };
  assert.deepEqual(decodeSettings(encodeSettings(settings)), settings);
  assert.equal(decodeSettings("d=any&m=nope"), null);
  assert.equal(decodeSettings(encodeSettings(settings).replace("c=us", "c=__proto__")), null);
});

test("live parts cover every ingredient once, and a missing part is reported as saved", () => {
  const ids = MARKETS.gb.ingredients.map((i) => i.id);
  const all = Array.from({ length: PARTS }, (_, i) => partIds(ids, i));
  assert.deepEqual(all.flat().sort(), [...ids].sort());
  const part = { source: "live" as const, fetchedAt: "2030-01-01T00:00:00Z", offers: { [all[0][0]]: {} } };
  const merged = mergeParts(catalogues.gb, ids, [part, null, null]);
  assert.equal(merged.source, "live");
  assert.equal(merged.savedItems, all[1].length + all[2].length);
  assert.equal(mergeParts(catalogues.gb, ids, [null, null, null]), catalogues.gb);
});

test("every saved product photo is a small local file", () => {
  const root = fileURLToPath(new URL("../..", import.meta.url));
  let checked = 0;
  for (const catalogue of Object.values(catalogues)) {
    for (const byStore of Object.values(catalogue.offers)) {
      for (const offers of Object.values(byStore)) {
        for (const offer of offers ?? []) {
          const local = localPhoto(offer.image);
          assert.ok(local?.startsWith("/p/"), offer.image);
          assert.ok(existsSync(`${root}/public${local}`), local);
          checked++;
        }
      }
    }
  }
  assert.ok(checked > 500, `only ${checked} photos checked`);
  assert.equal(localPhoto(undefined), undefined);
});
