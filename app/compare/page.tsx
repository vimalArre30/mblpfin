import SitePage from "@/components/site/SitePage";
import { pageMetadata } from "@/components/site/meta";

export const metadata = pageMetadata("compare", "/compare", "How MBL PFin compares with spreadsheets, bank apps, global trackers and loan apps, and who each one suits.");

export default function ComparePage() {
  return <SitePage page="compare" />;
}
