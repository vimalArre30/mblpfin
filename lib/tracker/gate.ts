import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getUserPlan, isOnboarded } from "@/lib/tracker/plan";

/** Signed in and onboarded, or sent where they need to go. */
export async function gate() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/tracker/login");
  const profile = await getUserPlan(supabase, user.id);
  if (!isOnboarded(profile)) redirect("/tracker/onboarding");
  return user;
}
