import type { Market } from "./markets.ts";

export const money = (value: number, market: Market, whole = false) =>
  market.currency === "ZAR"
    ? `R${value.toFixed(whole ? 0 : 2).replace(/\B(?=(\d{3})+(?!\d))/g, " ")}`
    : new Intl.NumberFormat(market.locale, { style: "currency", currency: market.currency, maximumFractionDigits: whole ? 0 : 2, minimumFractionDigits: whole ? 0 : 2 }).format(value);

export const amount = (value: number, unit: "g" | "ml" | "each", market: Market) => {
  if (unit === "each") return `${Math.ceil(value - 1e-9)}`;
  if (market.id === "us") {
    if (unit === "ml") return `${+(value / 29.57).toFixed(1)} fl oz`;
    return value >= 453.6 ? `${+(value / 453.6).toFixed(1)} lb` : `${+(value / 28.35).toFixed(1)} oz`;
  }
  if (value >= 1000) return `${+(value / 1000).toFixed(2)} ${unit === "g" ? "kg" : "L"}`;
  return `${Math.round(value)} ${unit}`;
};

export const when = (iso: string, market: Market) =>
  new Date(iso).toLocaleString(market.locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: market.timeZone });
