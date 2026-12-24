"use client";

import { useState } from "react";
import { amount, money } from "@/lib/format";
import { byWeightUnit } from "@/lib/match";
import { findStore, storeName, type Market } from "@/lib/markets";
import type { Basket, Line, ShopOption } from "@/lib/plan";
import type { Mode } from "./Planner";
import { Thumb } from "./Thumb";

type Props = {
  market: Market;
  mode: Mode;
  onMode: (mode: Mode) => void;
  chosen: Basket;
  view: { one: ShopOption; two: Basket; split: Basket; options: ShopOption[] };
};

/** A store's official logo on a white tile, with its name for screen readers or beside icon logos. */
function StoreIdentity({ market, id }: { market: Market; id: string }) {
  const [failed, setFailed] = useState(false);
  const store = findStore(market, id);
  const label = store?.name ?? id;
  const logo = failed ? undefined : store?.logo;
  const wordmark = Boolean(logo && store?.wordmark);
  return (
    <>
      <span
        aria-hidden="true"
        className={wordmark
          ? "inline-flex h-10 w-[144px] max-w-full shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-white px-2 shadow-sm"
          : "inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-white p-0.5 shadow-sm"}
      >
        {logo ? (
          // Local logo files are served by this site, so they need no image optimiser.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="" width={wordmark ? 128 : 32} height={wordmark ? 28 : 32} onError={() => setFailed(true)}
            className={wordmark ? "h-auto max-h-7 w-auto max-w-[128px] object-contain" : "size-full object-contain"} />
        ) : (
          <span className="text-base leading-none">🏪</span>
        )}
      </span>
      {wordmark ? <span className="sr-only">{label}</span> : <span>{label}</span>}
    </>
  );
}

export function Slip({ market, mode, onMode, chosen, view }: Props) {
  const [copied, setCopied] = useState(false);
  const cash = (value: number) => money(value, market);
  const name = (id: string) => storeName(market, id);
  // With only two shops, "two shops" already is the cheapest split.
  const tabs: [Mode, string, number][] = market.stores.length > 2
    ? [["one", "Main shop", view.one.total], ["two", "Two shops", view.two.total], ["split", "Cheapest", view.split.total]]
    : [["one", "Main shop", view.one.total], ["two", "Both shops", view.two.total]];
  const compareTitle = market.stores.length === 2
    ? "Compare both shops"
    : market.stores.length === 4
      ? "Compare the four shops"
      : `Compare the ${market.stores.length} shops`;
  const leftover = chosen.lines.reduce((sum, l) => sum + l.leftover, 0);
  const weight = (line: Line, unit: "lb" | "kg") =>
    +(line.packs * line.offer.size / (unit === "lb" ? 453.6 : 1000)).toFixed(unit === "lb" ? 1 : 2);
  const describe = (line: Line) => {
    const unit = line.offer.byWeight ?? byWeightUnit(line.offer.name);
    return unit
      ? `about ${weight(line, unit)} ${unit} at ${cash(line.offer.price)}/${unit} ${line.offer.name}`
      : `${line.packs} x ${line.offer.name}`;
  };

  const copyList = async () => {
    const text = chosen.stores
      .map((store) => [`*${name(store)}*`, ...chosen.lines.filter((l) => l.store === store).map((l) => `- ${describe(l)} (${cash(l.cost)})`)].join("\n"))
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(`${text}\n\nTotal ${cash(chosen.total)}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <aside id="slip" aria-label="Shopping list" className="scroll-mt-4 self-start lg:sticky lg:top-4">
      <div className="slip p-4 sm:p-5">
        <h2 className="text-xl font-bold">Shopping list</h2>
        <div role="group" aria-label="How many shops" className={`mt-3 grid gap-2 ${tabs.length > 2 ? "grid-cols-3" : "grid-cols-2"}`}>
          {tabs.map(([id, label, total]) => (
            <button key={id} aria-pressed={mode === id} onClick={() => onMode(id)} className={`btn flex-col gap-0 px-1 py-2 ${mode === id ? "border-accent bg-accent text-on-accent" : ""}`}>
              <span>{label}</span><span className="tabular text-xs font-normal">{cash(total)}</span>
            </button>
          ))}
        </div>
        <p className="mt-3 text-sm text-muted">
          {mode === "one" && `Main shop: ${name(view.one.store)}${view.one.missing ? ` with ${view.one.missing} item${view.one.missing > 1 ? "s" : ""} bought elsewhere` : ""}.`}
          {mode === "two" && `Split between ${view.two.stores.map(name).join(" and ")}.`}
          {mode === "split" && `Every item at its lowest price, across ${view.split.stores.length} shops.`}
        </p>

        <div className="mt-3 lg:max-h-[42vh] lg:overflow-y-auto" tabIndex={0} aria-label="Items">
          {chosen.stores.map((store) => (
            <div key={store} className="mb-3">
              <h3 className="flex min-h-10 items-center gap-2.5 border-b border-dashed border-line pb-1.5 text-sm font-bold uppercase tracking-wide">
                <StoreIdentity market={market} id={store} />
              </h3>
              <ul>
                {chosen.lines.filter((l) => l.store === store).map((line) => {
                  const unit = line.offer.byWeight ?? byWeightUnit(line.offer.name);
                  const product = line.offer.url
                    ? <a className="underline decoration-line underline-offset-2 hover:decoration-accent" href={line.offer.url} target="_blank" rel="noopener noreferrer">{line.offer.name}</a>
                    : line.offer.name;
                  return (
                    <li key={line.ingredient.id} className="flex items-start gap-3 py-1.5 text-sm">
                      <Thumb src={line.offer.image} />
                      <span className="min-w-0 flex-1">
                        {unit ? (
                          <>
                            <span className="block font-semibold">about {weight(line, unit)} {unit} at {cash(line.offer.price)}/{unit}</span>
                            <span className="block text-xs text-muted">{product}</span>
                          </>
                        ) : (
                          <>
                            <span className="font-semibold">{line.packs} × </span>
                            {product}
                          </>
                        )}
                        <span className="block text-xs text-muted">need {amount(line.needed, line.ingredient.unit, market)}{line.offer.promo ? ` · on offer: ${line.offer.promo}` : ""}</span>
                      </span>
                      <span className="tabular shrink-0 text-base font-semibold">{cash(line.cost)}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {chosen.unpriced.length > 0 && <p className="text-sm text-error">No price found for: {chosen.unpriced.map((i) => i.name).join(", ")}.</p>}
        </div>

        <div className="border-t-2 border-dashed border-line pt-3">
          <p className="flex items-baseline justify-between gap-3 text-xl font-bold">
            <span className={mode === "one" && view.one.missing ? "text-base sm:text-xl" : undefined}>
              {mode === "one" ? (view.one.missing ? "Main shop total (with fill-ins)" : "Main shop total") : "Total"}
            </span>
            <span className="tabular">{cash(chosen.total)}</span>
          </p>
          <p className="text-xs text-muted">Includes about {cash(leftover)} of food left over for next week.</p>
          <button className="btn mt-3 w-full" onClick={copyList}>{copied ? "Copied ✓" : "Copy list"}</button>
        </div>

        <details className="mt-3 text-sm">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">{compareTitle}</summary>
          <table className="w-full">
            <thead><tr className="text-left text-xs text-muted"><th className="py-1 font-medium">Main shop</th><th className="font-medium" title="Items bought at another shop">Fill-ins</th><th className="text-right font-medium">Week total</th></tr></thead>
            <tbody>
              {view.options.map((o) => (
                <tr key={o.store} className="border-t border-line">
                  <th scope="row" className="py-2 pr-2 text-left align-middle font-medium">
                    <span className="flex items-center gap-2.5">
                      <StoreIdentity market={market} id={o.store} />
                    </span>
                  </th>
                  <td className="tabular align-middle">{o.missing}</td>
                  <td className="tabular text-right align-middle">{cash(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </div>
      <div className="slip-edge" />
    </aside>
  );
}
