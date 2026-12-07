import { NextResponse, type NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const csrfCookie = req.cookies.get("pmrg_csrf")?.value;
  if (!csrfCookie || !csrfCookie.trim()) {
    const loginUrl = new URL("/login", req.url);
    const res = NextResponse.redirect(loginUrl);
    res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return res;
  }

  const res = NextResponse.next();
  res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
  return res;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/profile/:path*",
    "/payments/:path*",
    "/admin/:path*",
    "/interviewer/:path*",
  ],
};
