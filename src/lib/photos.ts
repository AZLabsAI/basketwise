import images from "../data/images.json" with { type: "json" };

const local = images as Record<string, string>;

/** A small copy of a retailer's photo served from this site, when one was saved. */
export const localPhoto = (url?: string) => (url ? (local[url] ?? url) : undefined);
