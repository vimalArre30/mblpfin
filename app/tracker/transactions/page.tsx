import { gate } from "@/lib/tracker/gate";
import TrackerApp from "@/components/tracker/newui/TrackerApp";

export const dynamic = "force-dynamic";
export const metadata = { title: "Transactions — MBL PFin" };

export default async function Page() {
  await gate();
  return <TrackerApp />;
}
