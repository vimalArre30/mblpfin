import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { IDLE_EXPIRY_MS } from "@/lib/whatsapp/handle";
import { maskPhone } from "@/lib/whatsapp/phone";

export const runtime = "nodejs";

function enabled() {
  return !!(
    process.env.WHATSAPP_ACCESS_TOKEN &&
    process.env.WHATSAPP_PHONE_NUMBER_ID &&
    process.env.WHATSAPP_APP_SECRET &&
    process.env.WHATSAPP_VERIFY_TOKEN
  );
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: link } = await supabase
    .from("whatsapp_links")
    .select("phone_e164, verified_at, last_message_at")
    .eq("user_id", user.id)
    .maybeSingle();
  const connected = !!link && Date.now() - new Date(link.last_message_at ?? link.verified_at).getTime() <= IDLE_EXPIRY_MS;

  return NextResponse.json({
    enabled: enabled(),
    bot_number: process.env.WHATSAPP_BOT_NUMBER?.replace(/\D/g, "") ?? null,
    connected,
    phone_masked: connected ? maskPhone(link.phone_e164) : null,
  });
}

/** Disconnect: removes the link. Entries are untouched. */
export async function DELETE() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = createAdminClient();
  const { error } = await admin.from("whatsapp_links").delete().eq("user_id", user.id);
  if (error) return NextResponse.json({ error: "Could not disconnect" }, { status: 500 });
  return new NextResponse(null, { status: 204 });
}
