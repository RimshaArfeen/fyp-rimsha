// proxy.ts  (Next.js 16 name for middleware.ts)
import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { homeFor, type Role } from "./lib/roles";

const ROLE_PREFIXES: Record<string, Role> = {
  "/coordinator": "coordinator",
  "/supervisor": "teacher",
  "/dashboard": "student",
  "/my-team": "student",
  "/teams": "student",
  "/project": "student",
  "/profile": "student",
};

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // On HTTPS, Auth.js names the cookie "__Secure-authjs.session-token".
  // getToken() looks for the non-secure name unless secureCookie is set.
  const secureCookie = req.cookies
    .getAll()
    .some((c) => c.name.startsWith("__Secure-authjs.session-token"));
  const token = await getToken({ req, secret: process.env.AUTH_SECRET, secureCookie });

  const match = Object.entries(ROLE_PREFIXES).find(
    ([p]) => pathname === p || pathname.startsWith(p + "/")
  );

  if (!match) {
    // /apply stays reachable: a returning user may need to apply for a new cycle.
    // The proxy only reads the cookie. Pages check the database and send a stale
    // cookie to /api/session/clear, so this redirect cannot loop.
    if (token && (pathname === "/login" || pathname === "/signup")) {
      return NextResponse.redirect(new URL(homeFor(token.role), req.url));
    }
    return NextResponse.next();
  }

  const [, required] = match;

  if (!token) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (token.role !== required) {
    return NextResponse.redirect(new URL("/post-login", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/coordinator/:path*",
    "/supervisor/:path*",
    "/dashboard/:path*",
    "/my-team/:path*",
    "/teams/:path*",
    "/project/:path*",
    "/profile/:path*",
    "/login",
    "/signup",
  ],
};
