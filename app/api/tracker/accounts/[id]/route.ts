import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/tracker/query-params";
import type { AccountKind } from "@/lib/tracker/money";

const KINDS: AccountKind[] = ["bank", "cash", "broker"];

/**
 * PATCH /api/tracker/accounts/:id  { name?, kind?, note?, archived? }
 * Accounts are archived, never deleted, so old entries keep their account.
 */
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { name?: string; kind?: string; note?: string | null; archived?: boolean; sort?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const patch: Record<string, unknown> = {};
  if (body.name !== undefined) {
    const name = body.name.trim();
    if (name.length < 1 || name.length > 60) return NextResponse.json({ error: "name_required" }, { status: 400 });
    patch.name = name;
  }
  if (body.kind !== undefined) {
    if (!KINDS.includes(body.kind as AccountKind)) return NextResponse.json({ error: "invalid_kind" }, { status: 400 });
    patch.kind = body.kind;
  }
  if (body.note !== undefined) patch.note = body.note?.trim() || null;
  if (body.sort !== undefined && Number.isInteger(body.sort)) patch.sort = body.sort;
  if (body.archived !== undefined) patch.archived_at = body.archived ? new Date().toISOString() : null;
  if (Object.keys(patch).length === 0) return NextResponse.json({ error: "nothing_to_update" }, { status: 400 });

  const { data, error } = await supabase
    .from("accounts")
    .update(patch)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id, name, kind, note, sort, archived_at")
    .single();
  if (error || !data) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ account: data });
}
