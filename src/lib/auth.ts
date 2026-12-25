import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, t } from "@/db";
import { SESSION_COOKIE, verifySession, homeFor, type Role } from "./session";
import { hasFeature, type Feature, type PlanId } from "./plans";
import { cache } from "react";
import { accessFor } from "./subscription";

export const getCurrent = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const s = await verifySession(token);
  if (!s) return null;
  const dbUser = await db.query.users.findFirst({ where: eq(t.users.id, s.uid) });
  if (!dbUser || !dbUser.active) return null;
  const superAdmin = dbUser.isSuperAdmin;
  // A super admin can open any business as its admin; everyone else only sees their own business.
  const companyId = superAdmin && s.cid ? s.cid : dbUser.companyId;
  const company = await db.query.companies.findFirst({ where: eq(t.companies.id, companyId) });
  if (!company) return null;
  const access = accessFor(company);
  // Expired past the read-only week, or suspended: nobody from that business can use it any more.
  if (!access.canLogin && !superAdmin) return null;
  const impersonating = superAdmin && companyId !== dbUser.companyId;
  const user = impersonating ? { ...dbUser, role: "ADMIN" as const } : dbUser;
  return { user, company, superAdmin, impersonating, access };
});

export async function requireUser(roles?: Role[]) {
  const cur = await getCurrent();
  if (!cur) redirect("/login");
  if (roles && !roles.includes(cur.user.role)) redirect(homeFor(cur.user.role));
  return cur;
}

export async function requireAdmin() {
  return requireUser(["ADMIN"]);
}

export async function requireSuperAdmin() {
  const cur = await getCurrent();
  if (!cur) redirect("/login");
  if (!cur.superAdmin) redirect("/");
  return cur;
}

export async function requireFeature(f: Feature) {
  const cur = await requireUser(["ADMIN", "MANAGER"]);
  if (!hasFeature(cur.company.plan as PlanId, f)) redirect(`/upgrade?feature=${f}`);
  return cur;
}

/** For API routes: returns null instead of redirecting */
export async function apiUser() {
  return getCurrent();
}
