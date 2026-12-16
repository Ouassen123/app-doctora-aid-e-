import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { appEnv } from "@/server/env";

const publicRoutes = new Set(["/", "/connexion", "/inscription", "/offline"]);
const protectedPrefixes = ["/onboarding", "/dashboard", "/bibliotheque", "/lecture", "/notebook", "/first-paper", "/progression", "/parametres", "/admin"];

function isProtectedPath(pathname: string) {
  return protectedPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function isPublicPath(pathname: string) {
  return publicRoutes.has(pathname) || pathname.startsWith("/auth/");
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(appEnv.supabaseUrl(), appEnv.supabaseAnonKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          request.cookies.set(name, value);
          response = NextResponse.next({ request });
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  let {
    data: { user },
  } = await supabase.auth.getUser();

  // Mode solo (dev local) : connexion automatique du compte fixe quand
  // SOLO_EMAIL/SOLO_PASSWORD sont définis. Retirer les variables = login normal.
  if (!user && process.env.SOLO_EMAIL && process.env.SOLO_PASSWORD) {
    const { data } = await supabase.auth.signInWithPassword({
      email: process.env.SOLO_EMAIL,
      password: process.env.SOLO_PASSWORD,
    });
    user = data.user;
  }

  const pathname = request.nextUrl.pathname;
  const isProtected = isProtectedPath(pathname);
  const isPublic = isPublicPath(pathname);

  if (!user && isProtected) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/connexion";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user && isPublic) {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = "/dashboard";
    dashboardUrl.search = "";
    return NextResponse.redirect(dashboardUrl);
  }

  if (user && isProtected) {
    const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");

    if (isAdminRoute) {
      const isAdmin = user.app_metadata?.role === "admin";

      if (!isAdmin) {
        const dashboardUrl = request.nextUrl.clone();
        dashboardUrl.pathname = "/dashboard";
        dashboardUrl.search = "";
        return NextResponse.redirect(dashboardUrl);
      }
    } else if (pathname !== "/onboarding") {
      const { data: profile, error: profileError } = await supabase
        .from("doctoral_profiles")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!profileError && !profile) {
        const onboardingUrl = request.nextUrl.clone();
        onboardingUrl.pathname = "/onboarding";
        onboardingUrl.search = "";
        return NextResponse.redirect(onboardingUrl);
      }
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-touch-icon.svg|manifest.webmanifest|robots.txt|sitemap.xml).*)"],
};
