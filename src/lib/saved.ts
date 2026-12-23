import gb from "@/data/snapshot-gb.json";
import us from "@/data/snapshot-us.json";
import za from "@/data/snapshot-za.json";
import type { MarketId } from "./markets";
import type { Catalogue } from "./types";

const saved = { us, gb, za } as unknown as Record<MarketId, Catalogue>;

export const savedCatalogue = (market: MarketId): Catalogue => ({ ...saved[market], source: "saved" });
