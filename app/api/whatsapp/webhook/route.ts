import { NextRequest, NextResponse } from "next/server";
import { parseMeta, verifySignature } from "@/lib/whatsapp/meta";
import { handleInbound } from "@/lib/whatsapp/handle";

export const runtime = "nodejs";
export const maxDuration = 60;
// Both Supabase databases are in AWS ap-northeast-1 (Tokyo). Each message makes a dozen or so
// queries, so run the function next to them: from the default US region each one cost ~150 ms.
export const preferredRegion = "hnd1";

/** Meta webhook handshake. */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const expected = process.env.WHATSAPP_VERIFY_TOKEN;
  if (expected && p.get("hub.mode") === "subscribe" && p.get("hub.verify_token") === expected) {
    return new NextResponse(p.get("hub.challenge") ?? "", {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }
  return new NextResponse("Forbidden", { status: 403 });
}

export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!verifySignature(raw, req.headers.get("x-hub-signature-256"))) {
    return new NextResponse("Invalid signature", { status: 401 });
  }

  let events;
  try {
    events = parseMeta(JSON.parse(raw));
  } catch {
    return NextResponse.json({ ok: true }); // malformed but signed: nothing to retry
  }

  for (const ev of events) {
    try {
      await handleInbound(ev);
    } catch (e) {
      console.error(`[whatsapp] unhandled error message_id=${ev.message_id}:`, (e as Error).message);
    }
  }
  // Always 200: Meta retries on non-2xx and we would double-process.
  return NextResponse.json({ ok: true });
}
