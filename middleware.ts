import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySessionToken } from "@/lib/session";

const SESSION_COOKIE = "admin_session";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // protect admin routes only
  if (pathname.startsWith("/admin")) {
    const token = req.cookies.get(SESSION_COOKIE)?.value;
    const role = await verifySessionToken(token);
    const isLoggedIn = role === "admin";

    if (!isLoggedIn && pathname !== "/admin/login") {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      return NextResponse.redirect(url);
    }

    // Already logged in and visiting the login page -> bounce to dashboard
    if (isLoggedIn && pathname === "/admin/login") {
      const url = req.nextUrl.clone();
      url.pathname = "/admin";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
