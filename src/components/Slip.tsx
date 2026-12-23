"use client";

import { useState } from "react";
import { amount, rand } from "@/lib/format";
import type { Basket, ShopOption } from "@/lib/plan";
import { STORES } from "@/lib/types";
import { storeName, type Mode } from "./Planner";

type Props = {
  mode: Mode;
  onMode: (mode: Mode) => void;
  chosen: Basket;
  view: { one: ShopOption; two: Basket; split: Basket; options: ShopOption[] };
};

export function Slip({ mode, onMode, chosen, view }: Props) {
  const [copied, setCopied] = useState(false);
  const tabs: [Mode, string, number][] = [
    ["one", "One shop", view.one.total],
    ["two", "Two shops", view.two.total],
    ["split", "Cheapest", view.split.total],
  ];
  const leftover = chosen.lines.reduce((sum, l) => sum + l.leftover, 0);

  const copyList = async () => {
    const text = chosen.stores
      .map((store) => [`*${storeName(store)}*`, ...chosen.lines.filter((l) => l.store === store).map((l) => `- ${l.packs} x ${l.offer.name} (${rand(l.cost)})`)].join("\n"))
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(`${text}\n\nTotal ${rand(chosen.total)}`);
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
        <div role="group" aria-label="How many shops" className="mt-3 grid grid-cols-3 gap-2">
          {tabs.map(([id, label, total]) => (
            <button key={id} aria-pressed={mode === id} onClick={() => onMode(id)} className={`btn flex-col gap-0 px-1 py-2 ${mode === id ? "border-accent bg-accent text-on-accent" : ""}`}>
              <span>{label}</span><span className="tabular text-xs font-normal">{rand(total)}</span>
            </button>
          ))}
        </div>
        <p className="mt-3 text-sm text-muted">
          {mode === "one" && `Mainly ${storeName(view.one.store)}${view.one.missing ? `, with ${view.one.missing} item${view.one.missing > 1 ? "s" : ""} it did not list bought elsewhere` : ""}.`}
          {mode === "two" && `Split between ${view.two.stores.map(storeName).join(" and ")}.`}
          {mode === "split" && `Every item at its lowest price, across ${view.split.stores.length} shops.`}
        </p>

        <div className="mt-3 lg:max-h-[42vh] lg:overflow-y-auto" tabIndex={0} aria-label="Items">
          {chosen.stores.map((store) => (
            <div key={store} className="mb-3">
              <h3 className="border-b border-dashed border-line pb-1 text-sm font-bold uppercase tracking-wide">{storeName(store)}</h3>
              <ul>
                {chosen.lines.filter((l) => l.store === store).map((line) => (
                  <li key={line.ingredient.id} className="flex justify-between gap-3 py-1.5 text-sm">
                    <span>
                      <span className="font-semibold">{line.packs} × </span>
                      {line.offer.url ? <a className="underline decoration-line underline-offset-2 hover:decoration-accent" href={line.offer.url} target="_blank" rel="noopener noreferrer">{line.offer.name}</a> : line.offer.name}
                      <span className="block text-xs text-muted">need {amount(line.needed, line.ingredient.unit)}{line.offer.promo ? ` · on offer: ${line.offer.promo}` : ""}</span>
                    </span>
                    <span className="tabular shrink-0">{rand(line.cost)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {chosen.unpriced.length > 0 && <p className="text-sm text-error">No price found for: {chosen.unpriced.map((i) => i.name).join(", ")}.</p>}
        </div>

        <div className="border-t-2 border-dashed border-line pt-3">
          <p className="flex justify-between text-xl font-bold"><span>Total</span><span className="tabular">{rand(chosen.total)}</span></p>
          <p className="text-xs text-muted">Includes about {rand(leftover)} of food left over for next week.</p>
          <button className="btn mt-3 w-full" onClick={copyList}>{copied ? "Copied ✓" : "Copy list"}</button>
        </div>

        <details className="mt-3 text-sm">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">Compare the four shops</summary>
          <table className="w-full">
            <thead><tr className="text-left text-xs text-muted"><th className="py-1 font-medium">Mainly at</th><th className="font-medium">Not listed</th><th className="text-right font-medium">Week total</th></tr></thead>
            <tbody>
              {view.options.map((o) => (
                <tr key={o.store} className="border-t border-line">
                  <th scope="row" className="py-1.5 text-left font-medium">{storeName(o.store)}<span className="block text-xs text-muted">{STORES.find((s) => s.id === o.store)!.branch}</span></th>
                  <td className="tabular">{o.missing}</td>
                  <td className="tabular text-right">{rand(o.total)}</td>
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
