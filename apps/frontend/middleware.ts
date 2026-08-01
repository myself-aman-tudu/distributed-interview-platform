import { NextRequest, NextResponse } from "next/server";

// Routes that require authentication
const PROTECTED = ["/dashboard", "/interviewer", "/assessment", "/room", "/admin"];

// Routes only interviewers can access
const INTERVIEWER_ONLY = ["/interviewer"];

// Routes only admins can access
const ADMIN_ONLY = ["/admin"];

// Routes only candidates can access
const CANDIDATE_ONLY = ["/dashboard", "/assessment"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED.some((p) => pathname.startsWith(p));
  if (!isProtected) return NextResponse.next();

  const token = request.cookies.get("access_token")?.value;
  const role  = request.cookies.get("user_role")?.value;

  if (!token) {
    return NextResponse.redirect(new URL("/auth/login", request.url));
  }

  if (ADMIN_ONLY.some((p) => pathname.startsWith(p)) && role !== "ADMIN") {
    return NextResponse.redirect(new URL("/auth/login", request.url));
  }

  if (INTERVIEWER_ONLY.some((p) => pathname.startsWith(p)) && role !== "INTERVIEWER") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (CANDIDATE_ONLY.some((p) => pathname.startsWith(p)) && (role === "INTERVIEWER" || role === "ADMIN")) {
    return NextResponse.redirect(new URL(role === "ADMIN" ? "/admin" : "/interviewer", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/interviewer/:path*", "/assessment/:path*", "/room/:path*", "/admin/:path*", "/collab/:path*"],
};
