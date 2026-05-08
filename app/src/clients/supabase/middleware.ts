import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { env } from "@/env";

const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function isStaticAsset(pathname: string) {
  return (
    pathname === "/_next" ||
    pathname.startsWith("/_next/") ||
    pathname === "/favicon.ico" ||
    pathname.startsWith("/api")
  );
}

function redirectTo(request: NextRequest, path: string) {
  const redirectUrl = request.nextUrl.clone();
  redirectUrl.pathname = path;

  return NextResponse.redirect(redirectUrl);
}

export async function updateSession(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const supabaseResponse = NextResponse.next({
    request: {
      headers: new Headers([...request.headers.entries(), ["x-pathname", pathname]]),
    },
  });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  // Refresh the session
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Static assets always pass through
  if (isStaticAsset(pathname)) return supabaseResponse;

  // Unauthenticated: auth pages pass, everything else → login
  if (!user) {
    if (pathname.startsWith("/auth")) return supabaseResponse;

    return redirectTo(request, "/auth/login");
  }

  // Auth pages are not accessible when logged in
  if (pathname.startsWith("/auth")) {
    return redirectTo(request, "/admin");
  }

  return supabaseResponse;
}
