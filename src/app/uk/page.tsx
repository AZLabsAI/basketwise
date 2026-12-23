import { Planner } from "@/components/Planner";
import { getCatalogue } from "@/lib/catalogue";

export const revalidate = 900;

export default async function Page() {
  return <Planner catalogue={await getCatalogue("gb")} />;
}
