import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * GET /api/public/spots
 *
 * How many of the 1,000 free spots are taken: every signed-up user counts,
 * including people who joined before the free offer. Returns only a number,
 * nothing about any user. Cached at the edge for a minute.
 */
export const revalidate = 60;

export async function GET() {
  try {
    const supabase = createAdminClient();
    const { count, error } = await supabase
      .from("user_profiles")
      .select("user_id", { count: "exact", head: true });
    if (error || count === null) throw error ?? new Error("no count");
    return NextResponse.json(
      { taken: count, total: 1000 },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
    );
  } catch {
    // The page keeps its sample figure hidden-then-restored; a failure just leaves it as is.
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
