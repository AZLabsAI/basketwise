export const rand = (value: number) => `R${value.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, " ")}`;
export const wholeRand = (value: number) => `R${Math.round(value)}`;

export const amount = (value: number, unit: "g" | "ml" | "each") => {
  if (unit === "each") return `${Math.ceil(value - 1e-9)}`;
  if (value >= 1000) return `${+(value / 1000).toFixed(2)} ${unit === "g" ? "kg" : "L"}`;
  return `${Math.round(value)} ${unit}`;
};

export const when = (iso: string) =>
  new Date(iso).toLocaleString("en-ZA", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Johannesburg" });
