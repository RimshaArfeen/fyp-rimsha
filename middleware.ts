// middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

const ROLE_PREFIXES: Record<string, "student" | "teacher" | "coordinator"> = {
  "/coordinator": "coordinator",
  "/supervisor": "teacher",
  "/dashboard": "student",
  "/my-team": "student",
  "/teams": "student",
  "/project": "student",
};

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = await getToken({
    req,
    secret: process.env.AUTH_SECRET,
    salt: "authjs.session-token",
  });

  const match = Object.entries(ROLE_PREFIXES).find(
    ([p]) => pathname === p || pathname.startsWith(p + "/")
  );

  if (!match) {
    if (
      token &&
      (pathname === "/login" || pathname === "/signup" || pathname === "/apply")
    ) {
      const home =
        token.role === "coordinator"
          ? "/coordinator"
          : token.role === "teacher"
            ? "/supervisor"
            : "/dashboard";
      return NextResponse.redirect(new URL(home, req.url));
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
    "/login",
    "/signup",
    "/apply",
  ],
};