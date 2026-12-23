import { Planner } from "@/components/Planner";
import { savedCatalogue } from "@/lib/saved";

export default function Page() {
  return <Planner saved={savedCatalogue("gb")} />;
}
