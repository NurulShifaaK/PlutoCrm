import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, t } from "@/db";
import { SESSION_COOKIE, signSession, homeFor } from "@/lib/session";
import { audit } from "@/lib/audit";
import { accessFor } from "@/lib/subscription";

// Simple in-memory brute-force protection (per email, per server instance)
const tries = new Map<string, { n: number; until: number }>();

export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  if (!email || !password) return NextResponse.json({ error: "Email and password required" }, { status: 400 });
  const key = String(email).toLowerCase().trim();
  const tr = tries.get(key);
  if (tr && tr.until > Date.now()) return NextResponse.json({ error: "Too many attempts. Try again in a few minutes." }, { status: 429 });
  const user = await db.query.users.findFirst({ where: eq(t.users.email, key) });
  const ok = user && user.active && (await bcrypt.compare(String(password), user.passwordHash));
  if (!ok) {
    const n = (tr?.n ?? 0) + 1;
    tries.set(key, { n, until: n >= 5 ? Date.now() + 5 * 60000 : 0 });
    return NextResponse.json({ error: "Wrong email or password" }, { status: 401 });
  }
  tries.delete(key);
  const company = await db.query.companies.findFirst({ where: eq(t.companies.id, user.companyId) });
  if (!company?.active && !user.isSuperAdmin) return NextResponse.json({ error: "This business account is inactive. Please contact your provider." }, { status: 403 });
  if (company && !accessFor(company).canLogin && !user.isSuperAdmin) return NextResponse.json({ error: "Your Pluto plan has expired and this account is now blocked. Please contact Pluto to renew – your data is safe." }, { status: 403 });
  const token = await signSession({ uid: user.id, cid: user.companyId, role: user.role, sa: user.isSuperAdmin || undefined });
  await audit(user.companyId, user.id, "login", "user", user.id);
  const res = NextResponse.json({ ok: true, role: user.role, home: user.isSuperAdmin ? "/platform" : homeFor(user.role) });
  res.cookies.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return res;
}
