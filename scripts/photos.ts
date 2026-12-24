// Downloads each retailer product photo once, shrinks it, and records where the
// app can find the small copy. The app then serves photos from its own domain.
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);
const OUT = fileURLToPath(new URL("../public/p/", import.meta.url));
const MAP = fileURLToPath(new URL("../src/data/images.json", import.meta.url));
const SNAPSHOTS = ["us", "gb", "za"];
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36";

type Offer = { image?: string };
type Catalogue = { offers: Record<string, Record<string, Offer[] | undefined>> };

function snapshotImages(): string[] {
  const urls = new Set<string>();
  for (const market of SNAPSHOTS) {
    const file = new URL(`../src/data/snapshot-${market}.json`, import.meta.url);
    const catalogue = JSON.parse(readFileSync(file, "utf8")) as Catalogue;
    for (const byStore of Object.values(catalogue.offers)) {
      for (const offers of Object.values(byStore)) {
        for (const offer of offers ?? []) if (offer.image?.startsWith("http")) urls.add(offer.image);
      }
    }
  }
  return [...urls];
}

async function shrink(url: string, name: string): Promise<string | undefined> {
  const tmp = join(tmpdir(), `bw-${name}`);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "image/avif,image/webp,image/*,*/*;q=0.8" },
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return undefined;
    const type = res.headers.get("content-type") ?? "";
    if (!type.startsWith("image/")) return undefined;
    writeFileSync(tmp, Buffer.from(await res.arrayBuffer()));
    const webp = `/p/${name}.webp`;
    try {
      await run("cwebp", ["-quiet", "-q", "70", "-resize", "128", "128", tmp, "-o", join(OUT, `${name}.webp`)]);
      return webp;
    } catch {
      /* cwebp could not read this format; try the OS image tool. */
    }
    const jpg = `/p/${name}.jpg`;
    try {
      await run("sips", ["-Z", "128", "-s", "format", "jpeg", "-s", "formatOptions", "65", tmp, "--out", join(OUT, `${name}.jpg`)]);
      return existsSync(join(OUT, `${name}.jpg`)) ? jpg : undefined;
    } catch {
      return undefined;
    }
  } catch {
    return undefined;
  } finally {
    rmSync(tmp, { force: true });
  }
}

/** Makes sure every snapshot photo has a small local copy and updates the mapping. */
export async function cachePhotos(): Promise<void> {
  mkdirSync(OUT, { recursive: true });
  const existing: Record<string, string> = existsSync(MAP) ? JSON.parse(readFileSync(MAP, "utf8")) : {};
  const known = new Set(Object.values(existing));
  const urls = snapshotImages();
  const map: Record<string, string> = {};
  let done = 0;
  let failed = 0;
  const queue = [...urls];
  async function worker() {
    for (let url = queue.shift(); url; url = queue.shift()) {
      const name = createHash("sha256").update(url).digest("hex").slice(0, 12);
      // Reuse a copy made earlier, so refreshing prices does not download the same photos again.
      const previous = existing[url];
      if (previous && known.has(previous) && existsSync(join(OUT, previous.replace(/^\/p\//, "")))) {
        map[url] = previous;
        done++;
        continue;
      }
      const local = await shrink(url, name);
      if (local) { map[url] = local; known.add(local); done++; }
      else failed++;
    }
  }
  await Promise.all(Array.from({ length: 10 }, worker));
  // Keep earlier mappings for products that live prices still reference.
  for (const [url, local] of Object.entries(existing)) {
    if (!map[url] && known.has(local) && existsSync(join(OUT, local.replace(/^\/p\//, "")))) map[url] = local;
  }
  const sorted = Object.fromEntries(Object.entries(map).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(MAP, JSON.stringify(sorted));
  const keep = new Set(Object.values(sorted).map((p) => p.replace(/^\/p\//, "")));
  for (const file of readdirSync(OUT)) if (!keep.has(file)) rmSync(join(OUT, file), { force: true });
  const bytes = readdirSync(OUT).reduce((sum, file) => sum + statSync(join(OUT, file)).size, 0);
  console.log(`\nphotos: ${done} local, ${failed} failed, ${Object.keys(sorted).length} mapped, ${(bytes / 1024).toFixed(0)} KB in public/p`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await cachePhotos();
