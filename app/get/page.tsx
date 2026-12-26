import SitePage from "@/components/site/SitePage";
import { pageMetadata } from "@/components/site/meta";

export const metadata = pageMetadata("get", "/get", "Use MBL PFin in any browser on your phone or laptop. Add it to your home screen. Android and iPhone apps are coming.");

export default function GetPage() {
  return <SitePage page="get" />;
}
