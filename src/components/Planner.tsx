"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { amount, money, when } from "@/lib/format";
import { mergeParts, PARTS, type Part } from "@/lib/live";
import { localise, MARKETS, storeName } from "@/lib/markets";
import {
  available, basket, bestOneShop, bestTwoShops, decodeSettings, encodeSettings, oneShop, planWeek, recipe,
  shoppingList, swaps, weekCost, type Settings,
} from "@/lib/plan";
import type { Diet } from "@/lib/recipes";
import type { Catalogue } from "@/lib/types";
import { Saved } from "./Saved";
import { Slip } from "./Slip";
import { Thumb } from "./Thumb";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DIETS: [Diet, string][] = [["any", "Everything"], ["no-red-meat", "No red meat"], ["vegetarian", "Vegetarian"]];
const PANTRY = ["oil", "curry", "rice", "maize", "onions"];

export type Mode = "one" | "two" | "split";

export function Planner({ initial, saved, fresh }: { initial: Catalogue; saved: Catalogue; fresh: boolean }) {
  const [catalogue, setCatalogue] = useState(initial);
  const [checking, setChecking] = useState(!fresh);
  // Once someone has chosen anything, new prices must not reshuffle their week.
  const touched = useRef(false);
  const market = MARKETS[saved.market];
  const cash = (value: number) => money(value, market);
  const ingredients = useMemo(() => new Map(market.ingredients.map((i) => [i.id, i])), [market]);
  const [settings, setAll] = useState<Settings>(() => ({
    market: market.id, people: market.people, budget: market.budget.start, diet: "any", have: [],
    meals: planWeek(initial, market.people, market.budget.start, "any"),
  }));
  const setSettings = (next: Settings) => {
    touched.current = true;
    setAll(next);
  };
  const [mode, setMode] = useState<Mode>("two");
  const [seed, setSeed] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [ready, setReady] = useState(false);

  // A shared link wins over the default week. Read after mount so the server HTML matches.
  useEffect(() => {
    const shared = decodeSettings(window.location.search);
    if (shared?.market === market.id) {
      touched.current = true;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAll(shared);
    }
    setReady(true);
  }, [market.id]);

  // Fresh prices are already in the page. Only ask for newer ones when they are missing or over six hours old.
  useEffect(() => {
    if (fresh) return;
    const abort = new AbortController();
    const load = async () => {
      const parts: (Part | null)[] = [];
      // One after another, to go easy on the price API.
      for (let i = 0; i < PARTS; i++) {
        parts.push(await fetch(`/api/prices/${market.id}/${i}`, { signal: abort.signal })
          .then((res) => (res.ok ? (res.json() as Promise<Part>) : null))
          .catch(() => null));
      }
      if (abort.signal.aborted) return;
      const live = mergeParts(saved, market.ingredients.map((i) => i.id), parts);
      setCatalogue(live);
      if (!touched.current) setAll((s) => ({ ...s, meals: planWeek(live, s.people, s.budget, s.diet, 0, s.have) }));
      setChecking(false);
    };
    load();
    return () => abort.abort();
  }, [market, saved, fresh]);

  useEffect(() => {
    if (ready && touched.current) window.history.replaceState(null, "", `?${encodeSettings(settings)}`);
  }, [settings, ready]);

  const view = useMemo(() => {
    const list = shoppingList(settings.meals, settings.people, settings.have);
    const all = market.stores.map((s) => s.id);
    const split = basket(catalogue, list, all);
    const options = oneShop(catalogue, list);
    const one = bestOneShop(options);
    const two = bestTwoShops(catalogue, list);
    const dearest = options[options.length - 1];
    return { split, options, one, two, dearest, swaps: swaps(catalogue, settings) };
  }, [catalogue, market, settings]);

  const chosen = mode === "one" ? view.one : mode === "two" ? view.two : view.split;
  const difference = settings.budget - chosen.total;
  const saving = view.dearest.total - chosen.total;

  const replan = (patch: Partial<Settings>, nextSeed = seed) => {
    const next = { ...settings, ...patch };
    setSeed(nextSeed);
    setOpen(null);
    setSettings({ ...next, meals: planWeek(catalogue, next.people, next.budget, next.diet, nextSeed, next.have) });
  };
  const setMeal = (slot: number, id: string) => setSettings({ ...settings, meals: settings.meals.with(slot, id) });

  const share = async () => {
    const url = `${window.location.origin}${market.path}?${encodeSettings(settings)}`;
    try {
      if (navigator.share) await navigator.share({ title: "Our week of dinners", url });
      else await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* the person closed the share sheet, or the browser blocked the clipboard */
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 lg:pb-10">
      <header className="flex items-center justify-between py-4">
        <p className="text-xl font-bold tracking-tight">Basket<span className="text-accent">wise</span></p>
        <nav aria-label="Country" className="flex gap-1">
          {Object.values(MARKETS).map((m) => (
            <Link key={m.id} href={m.path} aria-current={m.id === market.id ? "page" : undefined}
              className={`btn px-3 ${m.id === market.id ? "border-accent bg-accent text-on-accent" : "text-muted"}`}>
              <abbr title={m.label} className="no-underline">{m.id === "gb" ? "UK" : m.country}</abbr>
              <span className="hidden text-xs font-normal sm:inline">{m.currency}</span>
            </Link>
          ))}
        </nav>
      </header>

      <section className="py-4 sm:py-8">
        <h1 className="max-w-3xl text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
          Seven dinners, one budget, and the cheapest place to buy them.
        </h1>
        <p className="mt-3 max-w-2xl text-muted sm:text-lg">
          {market.intro} No account needed.
        </p>
      </section>

      <section aria-label="Your household" className="card grid gap-4 p-4 sm:grid-cols-[auto_1fr_1.4fr] sm:p-5">
        <div>
          <p className="mb-1 text-sm font-semibold">People</p>
          <div className="flex items-center gap-2">
            <button className="btn w-11 px-0" aria-label="One person fewer" disabled={settings.people <= 1} onClick={() => replan({ people: settings.people - 1 })}>−</button>
            <output className="tabular w-8 text-center text-xl font-bold">{settings.people}</output>
            <button className="btn w-11 px-0" aria-label="One person more" disabled={settings.people >= 12} onClick={() => replan({ people: settings.people + 1 })}>+</button>
          </div>
        </div>
        <label className="block">
          <span className="mb-1 flex justify-between text-sm font-semibold">
            Dinner budget for the week <output className="tabular">{money(settings.budget, market, true)}</output>
          </span>
          <input type="range" min={market.budget.min} max={market.budget.max} step={market.budget.step} value={settings.budget} onChange={(e) => replan({ budget: Number(e.target.value) })} className="h-11 w-full accent-(--accent)" />
        </label>
        <fieldset>
          <legend className="mb-1 text-sm font-semibold">We eat</legend>
          <div className="flex flex-wrap gap-2">
            {DIETS.map(([id, label]) => (
              <button key={id} aria-pressed={settings.diet === id} onClick={() => replan({ diet: id })} className={`btn ${settings.diet === id ? "border-accent bg-accent text-on-accent" : ""}`}>{label}</button>
            ))}
          </div>
          <p className="mt-1 text-xs text-muted">No recipe uses pork.</p>
        </fieldset>
        <fieldset className="sm:col-span-3">
          <legend className="mb-1 text-sm font-semibold">Already in the cupboard</legend>
          <div className="flex flex-wrap gap-2">
            {PANTRY.filter((id) => ingredients.has(id)).map((id) => {
              const label = ingredients.get(id)!.name;
              const on = settings.have.includes(id);
              return (
                <button key={id} aria-pressed={on} className={`btn ${on ? "border-accent text-accent" : "text-muted"}`}
                  onClick={() => setSettings({ ...settings, have: on ? settings.have.filter((h) => h !== id) : [...settings.have, id] })}>
                  {on ? "✓ " : ""}{label}
                </button>
              );
            })}
          </div>
        </fieldset>
      </section>

      <p role="status" key={`${mode}-${chosen.total}`} className={`flash mt-4 rounded-2xl p-4 text-lg font-semibold ${difference >= 0 ? "bg-save-bg text-save" : "card text-error"}`}>
        {difference >= 0
          ? `This week costs ${cash(chosen.total)}, ${cash(difference)} under budget.`
          : `This week costs ${cash(chosen.total)}, ${cash(-difference)} over budget. Try a swap below or raise the budget.`}
        {saving > 1 && <span className="block text-sm font-normal">That is {cash(saving)} less than buying the same dinners mainly at {storeName(market, view.dearest.store)}.</span>}
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_420px]">
        <div className="space-y-6">
          <section aria-labelledby="week">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 id="week" className="text-2xl font-bold">Your week</h2>
              <div className="flex gap-2">
                <button className="btn" onClick={() => replan({}, seed + 1)}>Shuffle</button>
                <button className="btn" onClick={share}>{copied ? "Link ready ✓" : "Share"}</button>
              </div>
            </div>
            <ol className="space-y-2">
              {settings.meals.map((id, slot) => {
                const meal = recipe(id)!;
                const photos = [...shoppingList([id], settings.people)]
                  .map(([ingredient, q]) => view.split.lines.find((l) => l.ingredient.id === ingredient)?.offer.image ?? basket(catalogue, new Map([[ingredient, q]]), market.stores.map((s) => s.id)).lines[0]?.offer.image)
                  .filter(Boolean)
                  .slice(0, 5);
                const cost = weekCost(catalogue, settings.meals, settings.people, settings.have)
                  - weekCost(catalogue, settings.meals.toSpliced(slot, 1), settings.people, settings.have);
                return (
                  <li key={slot} className="card p-3 sm:p-4">
                    <button className="flex w-full cursor-pointer items-start gap-3 text-left" aria-expanded={open === slot} onClick={() => setOpen(open === slot ? null : slot)}>
                      <span className="w-10 pt-0.5 text-sm font-bold text-accent">{DAYS[slot]}</span>
                      <span className="flex-1">
                        <span className="block font-semibold">{localise(meal.name, market)}</span>
                        <span className="block text-sm text-muted">{localise(meal.blurb, market)} {meal.minutes} min.</span>
                        <span aria-hidden className="mt-2 flex gap-1.5">{photos.map((src) => <Thumb key={src} src={src} className="size-10 sm:size-12" />)}</span>
                      </span>
                      <span className="tabular text-right text-base font-semibold" title="What this dinner adds to the week's shop">
                        +{money(cost, market, true)}
                        <span className="block text-xs font-normal text-muted">{open === slot ? "close" : "details"}</span>
                      </span>
                    </button>
                    {open === slot && (
                      <div className="mt-3 border-t border-line pt-3 text-sm">
                        <p>{localise(meal.steps, market)}</p>
                        <p className="mt-2 text-muted">
                          {[...shoppingList([id], settings.people)].map(([ingredient, q]) => `${ingredients.get(ingredient)?.name} ${amount(q, ingredients.get(ingredient)!.unit, market)}`).join(" · ")}
                        </p>
                        <label className="mt-3 block">
                          <span className="mb-1 block font-semibold">Change this dinner</span>
                          <select className="field" value={id} onChange={(e) => setMeal(slot, e.target.value)}>
                            {available(catalogue, settings.diet).map((r) => (
                              <option key={r.id} value={r.id} disabled={r.id !== id && settings.meals.includes(r.id)}>{localise(r.name, market)}</option>
                            ))}
                          </select>
                        </label>
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>

          {view.swaps.length > 0 && (
            <section aria-labelledby="swaps" className="card p-4 sm:p-5">
              <h2 id="swaps" className="text-xl font-bold">Swap to save</h2>
              <ul className="mt-2 divide-y divide-line">
                {view.swaps.map((swap) => (
                  <li key={swap.slot} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <p className="text-sm">
                      {DAYS[swap.slot]}: <s className="text-muted">{localise(swap.from.name, market)}</s> → <strong>{localise(swap.to.name, market)}</strong>
                      <span className="block font-semibold text-save">Saves about {money(swap.saving, market, true)}</span>
                    </p>
                    <button className="btn" onClick={() => setMeal(swap.slot, swap.to.id)}>Swap</button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <Saved catalogue={catalogue} settings={settings} total={view.two.total} onOpen={setSettings} />
        </div>

        <Slip market={market} mode={mode} onMode={setMode} chosen={chosen} view={view} />
      </div>

      <footer className="mt-10 border-t border-line pt-4 text-sm text-muted">
        <p>
          {catalogue.source === "live"
            ? `Prices fetched ${when(catalogue.fetchedAt, market)}.${checking ? " Checking for newer prices." : ""}`
            : `${checking ? "Checking live prices. Showing" : "Live prices are unavailable, so these are"} prices saved ${when(catalogue.fetchedAt, market)}.`}{" "}
          {catalogue.savedItems ? `${catalogue.savedItems} of ${market.ingredients.length} ingredients use prices saved ${when(saved.fetchedAt, market)}, because their search did not answer in time.` : ""}{" "}
          {market.where} Delivery fees, loyalty discounts, multi-buy deals and sales tax are not included.
          Product photos belong to their retailers. Check the label for allergens.
        </p>
        <p className="mt-2">Powered by the <a className="underline" href="https://azlabs.ai">AZ Labs Grocery Data API</a>. Basketwise is not affiliated with any retailer.</p>
      </footer>

      <a href="#slip" className="fixed inset-x-3 bottom-3 z-10 flex items-center justify-between rounded-2xl bg-accent px-5 py-3 font-semibold text-on-accent shadow-lg lg:hidden">
        <span>See shopping list</span><span className="tabular">{cash(chosen.total)}</span>
      </a>
    </div>
  );
}
