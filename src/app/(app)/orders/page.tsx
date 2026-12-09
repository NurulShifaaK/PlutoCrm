import Link from "next/link";
import { and, desc, eq, gte, ilike, or, sql } from "drizzle-orm";
import { Plus, Download } from "lucide-react";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { inr, fmtDate } from "@/lib/format";
import { Card, PageHeader, StatusBadge, Tabs, SearchBox } from "@/components/ui";

export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string; source?: string; q?: string; customerId?: string; repId?: string }> }) {
  const { company } = await requireUser();
  const sp = await searchParams;
  const where = and(
    eq(t.orders.companyId, company.id),
    sp.status ? eq(t.orders.status, sp.status as never) : undefined,
    sp.source ? eq(t.orders.source, sp.source as never) : undefined,
    sp.customerId ? eq(t.orders.customerId, sp.customerId) : undefined,
    sp.repId ? eq(t.orders.repId, sp.repId) : undefined,
    sp.q ? or(ilike(t.orders.number, `%${sp.q}%`), sql`exists (select 1 from customers c where c.id = ${t.orders.customerId} and c.name ilike ${"%" + sp.q + "%"})`) : undefined,
  );
  const orders = await db.query.orders.findMany({ where, with: { customer: true, rep: true, invoice: true }, orderBy: [desc(t.orders.createdAt)], limit: 200 });
  const [m] = await db.select({ v: sql<number>`coalesce(sum(${t.orders.total}),0)::float`, n: sql<number>`count(*)::int` }).from(t.orders)
    .where(and(eq(t.orders.companyId, company.id), gte(t.orders.createdAt, new Date(Date.now() - 30 * 86400000))));
  const q = (extra: string) => `/orders?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...Object.fromEntries(new URLSearchParams(extra)) })}`;
  return (
    <>
      <PageHeader title="Orders" crumbs={["Sales", "Orders"]}>
        <form><SearchBox defaultValue={sp.q} placeholder="Order no. or customer…" /></form>
        <a href="/api/export/orders" className="pill-ghost"><Download size={15} /> Export</a>
        <Link href="/orders/new" className="pill-primary"><Plus size={16} /> New order</Link>
      </PageHeader>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
        <div className="card"><div className="text-sm text-ink-soft">Last 30 days</div><div className="text-2xl font-semibold mt-1">{inr(m.v, { compact: true })}</div></div>
        <div className="card"><div className="text-sm text-ink-soft">Orders (30d)</div><div className="text-2xl font-semibold mt-1">{m.n}</div></div>
        <div className="card"><div className="text-sm text-ink-soft">Average order</div><div className="text-2xl font-semibold mt-1">{inr(m.n ? m.v / m.n : 0)}</div></div>
      </div>
      <Tabs active={sp.status ?? sp.source ?? "All"} items={[{ href: q(""), label: "All" }, { href: q("status=CONFIRMED"), label: "CONFIRMED" }, { href: q("status=DELIVERED"), label: "DELIVERED" }, { href: q("status=CANCELLED"), label: "CANCELLED" }, { href: q("source=FIELD"), label: "FIELD" }, { href: q("source=WHATSAPP"), label: "WHATSAPP" }]} />
      <Card>
        <div className="overflow-x-auto -mx-5 -my-2"><table className="tbl">
          <thead><tr><th>Order</th><th>Customer</th><th>Salesman</th><th>Source</th><th>Status</th><th>Invoice</th><th className="text-right">Total</th></tr></thead>
          <tbody>{orders.map((o) => (
            <tr key={o.id}>
              <td><Link href={`/orders/${o.id}`} className="font-medium hover:text-brand">{o.number}</Link><div className="text-[11px] text-ink-mute">{fmtDate(o.createdAt)}</div></td>
              <td><Link href={`/customers/${o.customerId}`} className="hover:text-brand">{o.customer.name}</Link><div className="text-[11px] text-ink-mute">{o.customer.city}</div></td>
              <td>{o.rep?.name ?? "Office"}</td><td><StatusBadge s={o.source} /></td><td><StatusBadge s={o.status} /></td>
              <td>{o.invoice ? <Link href={`/invoices/${o.invoice.id}`} className="text-brand">{o.invoice.number}</Link> : "—"}</td>
              <td className="text-right font-semibold">{inr(o.total)}</td>
            </tr>))}</tbody>
        </table></div>
      </Card>
    </>
  );
}
