import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getUserPlan, isOnboarded } from "@/lib/tracker/plan";
import { safeNextPath } from "@/lib/auth-redirect";
import { mayOpenDashboard } from "@/lib/home-redirect";

/**
 * Next.js 16 edge proxy (replaces middleware.ts) for "/" and all /tracker/* routes.
 *
 * 0. Signed in and opening "/" from outside the site → /tracker/dashboard
 * 1. Unauthenticated user → /tracker/login
 * 2. Authenticated on login page → /tracker/dashboard
 * 3. Authenticated, not yet onboarded, not already on onboarding → /tracker/onboarding
 */
export async function proxy(request: NextRequest) {
  const isHome = request.nextUrl.pathname === "/";
  if (
    isHome &&
    !mayOpenDashboard(
      request.headers.get("sec-fetch-site"),
      request.cookies.getAll().map((c) => c.name)
    )
  ) {
    return NextResponse.next();
  }

  // Start with a passthrough response so cookies can be mutated
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isLoginPage      = pathname.startsWith("/tracker/login");
  const isOnboardingPage = pathname === "/tracker/onboarding";

  if (isHome) {
    if (!user) return supabaseResponse;
    const url = request.nextUrl.clone();
    url.pathname = "/tracker/dashboard";
    url.search = "";
    const redirect = NextResponse.redirect(url);
    // Keep any session cookies Supabase refreshed during the check.
    supabaseResponse.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }

  // 1. Unauthenticated → send to login
  if (!user && !isLoginPage) {
    const url = request.nextUrl.clone();
    url.pathname = "/tracker/login";
    return NextResponse.redirect(url);
  }

  // 2. Authenticated + on login page → send to dashboard
  if (user && isLoginPage) {
    const next = safeNextPath(request.nextUrl.searchParams.get("next"));
    const url = request.nextUrl.clone();
    url.search = "";
    url.pathname = next ?? "/tracker/dashboard";
    return NextResponse.redirect(url);
  }

  // 3. Authenticated + NOT on login/onboarding → gate on onboarding completion
  if (user && !isLoginPage && !isOnboardingPage) {
    const profile = await getUserPlan(supabase, user.id);
    if (!isOnboarded(profile)) {
      const url = request.nextUrl.clone();
      url.pathname = "/tracker/onboarding";
      return NextResponse.redirect(url);
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/", "/tracker", "/tracker/:path*"],
};
