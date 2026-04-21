import { createServerSupabase } from "@/lib/supabase/server";
import { type NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const nextRaw = searchParams.get("next");
  const next =
    nextRaw && nextRaw.startsWith("/") && !nextRaw.startsWith("//")
      ? nextRaw
      : "/onboarding";

  if (code) {
    try {
      const supabase = await createServerSupabase();
      await supabase.auth.exchangeCodeForSession(code);
    } catch (e) {
      console.error("[auth/callback]", e);
      return NextResponse.redirect(
        new URL("/auth/login?error=confirm", origin),
      );
    }
  }

  return NextResponse.redirect(new URL(next, origin));
}
