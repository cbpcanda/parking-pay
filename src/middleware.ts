import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request: { headers: request.headers },
  });

  const pathname = request.nextUrl.pathname;

  if (pathname.startsWith("/operator")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.replace(/^\/operator/, "/admin");
    return NextResponse.redirect(url);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anon) {
    if (pathname.startsWith("/admin") || pathname.startsWith("/onboarding")) {
      return new NextResponse(
        "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY for accounts.",
        { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } },
      );
    }
    return supabaseResponse;
  }

  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: {
          name: string;
          value: string;
          options?: Record<string, unknown>;
        }[],
      ) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        supabaseResponse = NextResponse.next({
          request: { headers: request.headers },
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options as never),
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let onboardingDone = false;
  if (user) {
    const { data: profile, error: profileErr } = await supabase
      .from("profiles")
      .select("onboarding_completed_at")
      .eq("id", user.id)
      .maybeSingle();
    if (!profileErr && profile) {
      onboardingDone = !!profile.onboarding_completed_at;
    }
  }

  if (pathname.startsWith("/auth/callback")) {
    return supabaseResponse;
  }

  if (
    (pathname.startsWith("/auth/login") || pathname.startsWith("/auth/signup")) &&
    user
  ) {
    const dest = onboardingDone ? "/admin" : "/onboarding";
    return NextResponse.redirect(new URL(dest, request.url));
  }

  if (pathname.startsWith("/admin")) {
    if (!user) {
      const u = new URL("/auth/login", request.url);
      u.searchParams.set("next", pathname);
      return NextResponse.redirect(u);
    }
    if (!onboardingDone) {
      return NextResponse.redirect(new URL("/onboarding", request.url));
    }
  }

  if (pathname.startsWith("/onboarding")) {
    if (!user) {
      const u = new URL("/auth/login", request.url);
      u.searchParams.set("next", "/onboarding");
      return NextResponse.redirect(u);
    }
    if (onboardingDone) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
