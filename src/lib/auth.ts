import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, t } from "@/db";
import { SESSION_COOKIE, verifySession } from "./session";
import { hasFeature, type Feature, type PlanId } from "./plans";
import { cache } from "react";

export const getCurrent = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const s = await verifySession(token);
  if (!s) return null;
  const user = await db.query.users.findFirst({ where: eq(t.users.id, s.uid) });
  if (!user || !user.active) return null;
  const company = await db.query.companies.findFirst({ where: eq(t.companies.id, user.companyId) });
  if (!company) return null;
  return { user, company };
});

export async function requireUser(roles?: ("ADMIN" | "MANAGER" | "REP")[]) {
  const cur = await getCurrent();
  if (!cur) redirect("/login");
  if (roles && !roles.includes(cur.user.role)) redirect(cur.user.role === "REP" ? "/rep" : "/");
  return cur;
}

export async function requireFeature(f: Feature) {
  const cur = await requireUser();
  if (!hasFeature(cur.company.plan as PlanId, f)) redirect(`/upgrade?feature=${f}`);
  return cur;
}

/** For API routes: returns null instead of redirecting */
export async function apiUser() {
  return getCurrent();
}
