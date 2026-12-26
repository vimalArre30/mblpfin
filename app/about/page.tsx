import SitePage from "@/components/site/SitePage";
import { pageMetadata } from "@/components/site/meta";

export const metadata = pageMetadata("about", "/about", "MBL PFin is MrBottomLine Personal Finance, built by Vimal for how money really moves in India.");

export default function AboutPage() {
  return <SitePage page="about" />;
}
