import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, t } from "@/db";
import { SESSION_COOKIE, signSession } from "@/lib/session";
import { audit } from "@/lib/audit";

export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  if (!email || !password) return NextResponse.json({ error: "Email and password required" }, { status: 400 });
  const user = await db.query.users.findFirst({ where: eq(t.users.email, String(email).toLowerCase().trim()) });
  if (!user || !user.active || !(await bcrypt.compare(String(password), user.passwordHash)))
    return NextResponse.json({ error: "Wrong email or password" }, { status: 401 });
  const token = await signSession({ uid: user.id, cid: user.companyId, role: user.role });
  await audit(user.companyId, user.id, "login", "user", user.id);
  const res = NextResponse.json({ ok: true, role: user.role });
  res.cookies.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return res;
}
