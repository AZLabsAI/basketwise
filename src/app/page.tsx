import { Planner } from "@/components/Planner";
import { savedCatalogue } from "@/lib/saved";
import { displayCatalogue } from "@/lib/serverCatalogue";

// Rendered per request so the page starts with the latest cached prices, not a build-time snapshot.
export const dynamic = "force-dynamic";

export default async function Page() {
  const saved = savedCatalogue("us");
  const { catalogue, fresh } = await displayCatalogue("us", saved);
  return <Planner initial={catalogue} saved={saved} fresh={fresh} />;
}
