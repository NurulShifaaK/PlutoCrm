import Link from "next/link";
import { desc, sql } from "drizzle-orm";
import { Plus } from "lucide-react";
import { db, t } from "@/db";
import { requireSuperAdmin } from "@/lib/auth";
import { inr, fmtDate } from "@/lib/format";
import { PLANS, type PlanId } from "@/lib/plans";
import { Card, PageHeader, Badge } from "@/components/ui";
import { openAsAdmin } from "./actions";

export const dynamic = "force-dynamic";

export default async function Platform() {
  await requireSuperAdmin();
  const rows = await db.select({
    c: t.companies,
    users: sql<number>`(select count(*) from users u where u.company_id = "companies"."id" and u.active)::int`,
    orders30: sql<number>`(select count(*) from orders o where o.company_id = "companies"."id" and o.created_at > now() - interval '30 days')::int`,
    billed: sql<number>`(select coalesce(sum(total),0) from platform_invoices p where p.company_id = "companies"."id" and p.status <> 'CANCELLED')::float`,
    paid: sql<number>`(select coalesce(sum(total),0) from platform_invoices p where p.company_id = "companies"."id" and p.status = 'PAID')::float`,
    lastLogin: sql<Date | null>`(select max(a.created_at) from audit_logs a where a.company_id = "companies"."id" and a.action = 'login')`,
  }).from(t.companies).orderBy(desc(t.companies.createdAt));
  const [s] = await db.select({
    paid: sql<number>`coalesce(sum(total) filter (where status = 'PAID'),0)::float`,
    due: sql<number>`coalesce(sum(total) filter (where status = 'UNPAID'),0)::float`,
    free: sql<number>`count(*) filter (where status = 'FREE')::int`,
  }).from(t.platformInvoices);
  return (
    <>
      <PageHeader title="Businesses" crumbs={["Platform", "Businesses"]}>
        <Link href="/platform/businesses/new" className="pill-primary"><Plus size={16} /> New business</Link>
      </PageHeader>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <div className="card-dark"><div className="text-sm text-white/70">Businesses</div><div className="text-3xl font-semibold mt-1">{rows.length}</div><div className="text-xs text-white/60">{rows.filter((r) => r.c.active).length} active</div></div>
        <div className="card"><div className="text-sm text-ink-soft">Collected</div><div className="text-3xl font-semibold mt-1 text-[#178A4C]">{inr(s.paid)}</div></div>
        <div className="card"><div className="text-sm text-ink-soft">Unpaid invoices</div><div className="text-3xl font-semibold mt-1 text-[#C42B2B]">{inr(s.due)}</div></div>
        <div className="card"><div className="text-sm text-ink-soft">Free licences</div><div className="text-3xl font-semibold mt-1">{s.free}</div></div>
      </div>
      <Card>
        <div className="overflow-x-auto -mx-5 -my-2"><table className="tbl">
          <thead><tr><th>Business</th><th>Plan</th><th className="text-right">Users</th><th className="text-right">Orders (30d)</th><th className="text-right">Billed</th><th className="text-right">Paid</th><th>Last login</th><th></th></tr></thead>
          <tbody>{rows.map(({ c, users, orders30, billed, paid, lastLogin }) => (
            <tr key={c.id} className={c.active ? "" : "opacity-50"}>
              <td><Link href={`/platform/businesses/${c.id}`} className="font-medium hover:text-brand">{c.name}</Link><div className="text-[11px] text-ink-mute">Since {fmtDate(c.createdAt)}{!c.active && " · inactive"}</div></td>
              <td><Badge tone="violet">{PLANS[c.plan as PlanId].name}</Badge></td>
              <td className="text-right">{users}</td><td className="text-right">{orders30}</td>
              <td className="text-right">{inr(billed)}</td><td className="text-right font-semibold">{inr(paid)}</td>
              <td>{lastLogin ? fmtDate(lastLogin) : "—"}</td>
              <td className="text-right"><form action={openAsAdmin.bind(null, c.id)}><button className="pill-ghost h-8 text-xs">Open CRM</button></form></td>
            </tr>))}</tbody>
        </table></div>
      </Card>
    </>
  );
}
