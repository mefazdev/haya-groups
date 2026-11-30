import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, clearSessionCookieHeaders, isValidSession } from "@/lib/estimate/auth";

const ADCO_ROOT = "/adco";
const LOGIN_PATH = "/adco/login";
const SHARE_PREFIX = "/adco/share";
const PURCHASE_ORDER_PREFIX = "/adco/purchase/order";
const API_PREFIX = "/adco/api";
const PUBLIC_PWA_ASSETS = new Set([
  "/adco/manifest.webmanifest",
  "/adco/sw.js",
  "/adco/icon-192.png",
  "/adco/icon-512.png",
  "/adco/icon-maskable-512.png",
  "/adco/apple-touch-icon.png",
]);

export function proxy(request: NextRequest) {
  const { pathname, searchParams, search } = request.nextUrl;

  // Redirect legacy /estimates URLs cleanly to /adco equivalents.
  if (pathname === "/estimates" || pathname.startsWith("/estimates/")) {
    const mappedPath =
      pathname === "/estimates/catering"
        ? "/adco/estimates"
        : pathname.replace(/^\/estimates/, "/adco");
    return NextResponse.redirect(new URL(`${mappedPath}${search}`, request.url));
  }

  if (
    pathname === SHARE_PREFIX ||
    pathname.startsWith(`${SHARE_PREFIX}/`) ||
    pathname.startsWith(`${PURCHASE_ORDER_PREFIX}/`) ||
    pathname.startsWith(`${API_PREFIX}/`) ||
    PUBLIC_PWA_ASSETS.has(pathname)
  ) {
    return NextResponse.next();
  }

  const onLoginPage = pathname === LOGIN_PATH;
  if (onLoginPage && searchParams.get("logged_out") === "1") {
    const res = NextResponse.next();
    for (const header of clearSessionCookieHeaders()) {
      res.headers.append("Set-Cookie", header);
    }
    return res;
  }

  const sessionCookies = request.cookies.getAll(SESSION_COOKIE);
  const signedIn = sessionCookies.some((c) => isValidSession(c.value));

  if (signedIn && onLoginPage) return NextResponse.redirect(new URL(ADCO_ROOT, request.url));
  if (!signedIn && !onLoginPage) return NextResponse.redirect(new URL(LOGIN_PATH, request.url));

  const res = NextResponse.next();
  if (signedIn && sessionCookies.length > 1) {
    res.headers.append("Set-Cookie", clearSessionCookieHeaders()[0]);
  }
  return res;
}

export const config = {
  matcher: ["/adco", "/adco/:path*", "/estimates", "/estimates/:path*"],
};
