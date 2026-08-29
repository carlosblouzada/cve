import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { debugLog } from "@/lib/debug-log";

function hasAuthCookie(request: NextRequest) {
  return request.cookies.getAll().some(
    (c) => c.name.startsWith("sb-") && c.name.includes("-auth-token"),
  );
}

export async function updateSession(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const mwStart = Date.now();

  if (path.startsWith("/api/cron/")) {
    return NextResponse.next({ request });
  }

  const isAuthPage =
    path.startsWith("/login") ||
    path.startsWith("/cadastro") ||
    path.startsWith("/auth/");
  const isPublic = path === "/" || isAuthPage;

  if (isPublic && !hasAuthCookie(request)) {
    debugLog({
      location: "middleware.ts:public-skip",
      message: "middleware skipped supabase",
      data: { path, ms: Date.now() - mwStart },
      hypothesisId: "H-A",
    });
    return NextResponse.next({ request });
  }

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
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const authStart = Date.now();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user ?? null;
  let authMs = Date.now() - authStart;

  const expiresAt = session?.expires_at ? session.expires_at * 1000 : 0;
  const shouldRefresh =
    Boolean(session) && expiresAt - Date.now() < 5 * 60 * 1000;

  if (shouldRefresh) {
    const refreshStart = Date.now();
    await supabase.auth.getUser();
    authMs += Date.now() - refreshStart;
  }

  debugLog({
    location: "middleware.ts:getSession",
    message: "middleware session check",
    data: {
      path,
      authMs,
      hasUser: Boolean(user),
      refreshed: shouldRefresh,
    },
    hypothesisId: "H-A",
    runId: "post-fix",
  });

  if (!user && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (user && isAuthPage) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  if (user && path.startsWith("/admin")) {
    const adminStart = Date.now();
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, active")
      .eq("id", user.id)
      .single();
    debugLog({
      location: "middleware.ts:admin-profile",
      message: "middleware admin profile check",
      data: { path, adminMs: Date.now() - adminStart },
      hypothesisId: "H-A",
    });

    if (!profile || profile.role !== "admin" || !profile.active) {
      const url = request.nextUrl.clone();
      url.pathname = "/dashboard";
      return NextResponse.redirect(url);
    }
  }

  debugLog({
    location: "middleware.ts:done",
    message: "middleware complete",
    data: { path, totalMs: Date.now() - mwStart },
    hypothesisId: "H-A",
    runId: "post-fix",
  });

  return supabaseResponse;
}
