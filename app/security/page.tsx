import SitePage from "@/components/site/SitePage";
import { pageMetadata } from "@/components/site/meta";

export const metadata = pageMetadata("security", "/security", "What MBL PFin stores, who can see it, and what happens when you use voice. No ads, no selling your data.");

export default function SecurityPage() {
  return <SitePage page="security" />;
}
