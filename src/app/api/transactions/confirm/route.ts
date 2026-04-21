import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const sessionId =
    typeof payload === "object" &&
    payload !== null &&
    "sessionId" in payload &&
    typeof (payload as { sessionId: unknown }).sessionId === "string"
      ? (payload as { sessionId: string }).sessionId.trim()
      : "";

  if (!sessionId) {
    return NextResponse.json(
      { error: "sessionId is required." },
      { status: 400 },
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ ok: true, persisted: false });
  }

  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("transactions")
    .update({
      status: "succeeded",
      completed_at: now,
      updated_at: now,
    })
    .eq("paymongo_checkout_session_id", sessionId)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("[transactions/confirm]", error);
    return NextResponse.json(
      { error: "Could not update transaction." },
      { status: 502 },
    );
  }

  return NextResponse.json({
    ok: true,
    persisted: true,
    updated: data !== null,
  });
}
