import SitePage from "@/components/site/SitePage";
import { pageMetadata } from "@/components/site/meta";

export const metadata = pageMetadata("freelancers", "/freelancers", "Track every income and every account without mixing them up. An expense and income tracker for freelancers in India.");

export default function FreelancersPage() {
  return <SitePage page="freelancers" />;
}
