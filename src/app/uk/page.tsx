import { Planner } from "@/components/Planner";
import { getCatalogue } from "@/lib/catalogue";

export const revalidate = 21600;

export default async function Page() {
  return <Planner catalogue={await getCatalogue("gb")} />;
}
