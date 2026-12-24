import { getPart } from "@/lib/catalogue";
import { PARTS } from "@/lib/live";
import { MARKETS, type MarketId } from "@/lib/markets";

/**
 * A third of one market's live prices. Pages never wait for this: they show saved
 * prices first and ask for these afterwards, so a slow price API cannot break a page.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ market: string; part: string }> }) {
  const { market, part } = await params;
  const index = Number(part);
  if (!Object.hasOwn(MARKETS, market) || !/^\d$/.test(part) || index >= PARTS) {
    return Response.json({ error: "not found" }, { status: 404 });
  }
  const { catalogue, complete } = await getPart(market as MarketId, index);
  return Response.json(catalogue, {
    // Lets a CDN keep a complete part for six hours. Amplify did not do so in testing, so
    // what protects the API quota is the six-hour cache on each search.
    headers: { "Cache-Control": `public, max-age=0, s-maxage=${complete ? 21600 : 60}, stale-while-revalidate=21600` },
  });
}
