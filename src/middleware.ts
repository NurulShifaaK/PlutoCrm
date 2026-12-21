import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession, homeFor } from "@/lib/session";

const PUBLIC = ["/login", "/welcome", "/api/auth", "/api/cron", "/api/webhooks", "/_next", "/favicon", "/manifest", "/sw.js", "/icon"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.some((p) => pathname.startsWith(p))) return NextResponse.next();
  const s = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!s) {
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    // Visitors see the product landing page; everything else asks them to log in
    if (pathname === "/") return NextResponse.rewrite(new URL("/welcome", req.url));
    return NextResponse.redirect(new URL("/login", req.url));
  }
  // Field staff live in their own mobile apps
  if (s.role === "REP" && !pathname.startsWith("/rep") && !pathname.startsWith("/api/")) return NextResponse.redirect(new URL(homeFor("REP"), req.url));
  if (s.role === "DELIVERY" && !pathname.startsWith("/delivery") && !pathname.startsWith("/api/")) return NextResponse.redirect(new URL(homeFor("DELIVERY"), req.url));
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
