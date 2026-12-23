import { getCatalogue } from "@/lib/catalogue";
import { MARKETS, type MarketId } from "@/lib/markets";

/**
 * Live prices for one market. Pages never wait for this: they show saved prices
 * first and ask for these afterwards, so a slow price API cannot break a page.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ market: string }> }) {
  const { market } = await params;
  if (!Object.hasOwn(MARKETS, market)) return Response.json({ error: "unknown market" }, { status: 404 });
  const { catalogue, complete } = await getCatalogue(market as MarketId);
  return Response.json(catalogue, {
    // Ask again soon if anything was missed; searches that worked stay cached.
    headers: { "Cache-Control": `public, max-age=0, s-maxage=${complete ? 900 : 30}` },
  });
}
