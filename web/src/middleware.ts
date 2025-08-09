import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const PROTECTED = [
  "/dashboard",
  "/transactions",
  "/budgets",
  "/reports",
  "/settings",
];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isProtected = PROTECTED.some((p) => pathname.startsWith(p));
  if (!isProtected) return NextResponse.next();

  const cookieName = process.env.NEXT_PUBLIC_ACCESS_COOKIE_NAME || "access";
  const token = req.cookies.get(cookieName)?.value || req.cookies.get("accessToken")?.value;
  if (!token) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/transactions/:path*",
    "/budgets/:path*",
    "/reports/:path*",
    "/settings/:path*",
  ],
};


