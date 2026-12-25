import "server-only";
import { desc, sql } from "drizzle-orm";
import { db, t } from "@/db";
import { accessFor } from "@/lib/subscription";

/** All businesses with usage, money and licence status – used by the dashboard and the list. */
export async function businessRows() {
  const rows = await db.select({
    c: t.companies,
    users: sql<number>`(select count(*) from users u where u.company_id = "companies"."id" and u.active)::int`,
    own: sql<boolean>`exists(select 1 from users u where u.company_id = "companies"."id" and u.is_super_admin)`,
    admin: sql<string | null>`(select u.name from users u where u.company_id = "companies"."id" and u.role = 'ADMIN' order by u.created_at limit 1)`,
    orders30: sql<number>`(select count(*) from orders o where o.company_id = "companies"."id" and o.created_at > now() - interval '30 days')::int`,
    billed: sql<number>`(select coalesce(sum(total),0) from platform_invoices p where p.company_id = "companies"."id" and p.status <> 'CANCELLED')::float`,
    received: sql<number>`(select coalesce(sum(case when status = 'PAID' then greatest(amount_paid, total) when status = 'PARTIAL' then amount_paid else 0 end),0) from platform_invoices p where p.company_id = "companies"."id")::float`,
    lastLogin: sql<Date | null>`(select max(a.created_at) from audit_logs a where a.company_id = "companies"."id" and a.action = 'login')`,
  }).from(t.companies).orderBy(desc(t.companies.createdAt));
  return rows.map((r) => ({ ...r, access: accessFor(r.c) }));
}
export type BusinessRow = Awaited<ReturnType<typeof businessRows>>[number];

export function reminderText(name: string, admin: string | null, until: Date | null, status: string) {
  const d = until ? until.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) : "";
  return status === "EXPIRING"
    ? `Hi ${admin ?? ""}, your Pluto CRM plan for ${name} ends on ${d}. Please renew before then so your team isn't interrupted. Reply here to get your renewal receipt. – Pluto`
    : `Hi ${admin ?? ""}, your Pluto CRM plan for ${name} expired on ${d}. The CRM is now read-only and logins will be blocked 7 days after expiry. Please renew to continue – your data is safe. – Pluto`;
}
export function waLink(phone: string | null, text: string) {
  const d = (phone ?? "").replace(/\D/g, "");
  return `https://wa.me/${d ? (d.length === 10 ? "91" + d : d) : ""}?text=${encodeURIComponent(text)}`;
}
