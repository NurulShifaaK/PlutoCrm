import Link from "next/link";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { Download } from "lucide-react";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { inr, fmtDate } from "@/lib/format";
import { Card, PageHeader, StatusBadge, Tabs, SearchBox } from "@/components/ui";

export default async function Invoices({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; customerId?: string }> }) {
  const { company } = await requireUser();
  const sp = await searchParams;
  const where = and(eq(t.invoices.companyId, company.id), sp.status ? eq(t.invoices.status, sp.status as never) : undefined,
    sp.customerId ? eq(t.invoices.customerId, sp.customerId) : undefined,
    sp.q ? or(ilike(t.invoices.number, `%${sp.q}%`), sql`exists (select 1 from customers c where c.id = ${t.invoices.customerId} and c.name ilike ${"%" + sp.q + "%"})`) : undefined);
  const list = await db.query.invoices.findMany({ where, with: { customer: true }, orderBy: [desc(t.invoices.issueDate)], limit: 200 });
  const sums = await db.select({ status: t.invoices.status, n: sql<number>`count(*)::int`, bal: sql<number>`sum(${t.invoices.total} - ${t.invoices.paid})::float` })
    .from(t.invoices).where(eq(t.invoices.companyId, company.id)).groupBy(t.invoices.status);
  const g = (s: string) => sums.find((x) => x.status === s);
  const aging = await db.select({
    b: sql<string>`case when now() - ${t.invoices.dueDate} < interval '15 days' then '0-15' when now() - ${t.invoices.dueDate} < interval '30 days' then '15-30' when now() - ${t.invoices.dueDate} < interval '60 days' then '30-60' else '60+' end`,
    v: sql<number>`sum(${t.invoices.total} - ${t.invoices.paid})::float`,
  }).from(t.invoices).where(and(eq(t.invoices.companyId, company.id), eq(t.invoices.status, "OVERDUE"))).groupBy(sql`1`);
  return (
    <>
      <PageHeader title="Invoices & Collections" crumbs={["Sales", "Invoices"]}>
        <form><SearchBox defaultValue={sp.q} placeholder="Invoice no. or customer…" /></form>
        <a href="/api/export/invoices" className="pill-ghost"><Download size={15} /> Export</a>
      </PageHeader>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <div className="card"><div className="text-sm text-ink-soft">Unpaid</div><div className="text-2xl font-semibold mt-1">{inr((g("UNPAID")?.bal ?? 0) + (g("PARTIAL")?.bal ?? 0), { compact: true })}</div><div className="text-xs text-ink-mute">{(g("UNPAID")?.n ?? 0) + (g("PARTIAL")?.n ?? 0)} invoices</div></div>
        <div className="card ring-1 ring-[#F6C9C9]"><div className="text-sm text-ink-soft">Overdue</div><div className="text-2xl font-semibold mt-1 text-[#C42B2B]">{inr(g("OVERDUE")?.bal ?? 0, { compact: true })}</div><div className="text-xs text-ink-mute">{g("OVERDUE")?.n ?? 0} invoices</div></div>
        <div className="card lg:col-span-2"><div className="text-sm text-ink-soft mb-2">Overdue by days</div>
          <div className="grid grid-cols-4 gap-2">{["0-15", "15-30", "30-60", "60+"].map((b, i) => <div key={b} className={`rounded-2xl p-2.5 ${["bg-brand-soft", "bg-[#FFF3DC]", "bg-[#FDE8E8]", "bg-ink text-white"][i]}`}><div className="text-[11px] opacity-70">{b} days</div><div className="font-semibold">{inr(aging.find((a) => a.b === b)?.v ?? 0, { compact: true })}</div></div>)}</div>
        </div>
      </div>
      <Tabs active={sp.status ?? "All"} items={[{ href: "/invoices", label: "All" }, ...["UNPAID", "PARTIAL", "OVERDUE", "PAID"].map((s) => ({ href: `/invoices?status=${s}`, label: s, count: g(s)?.n ?? 0 }))]} />
      <Card>
        <div className="overflow-x-auto -mx-5 -my-2"><table className="tbl">
          <thead><tr><th>Invoice</th><th>Customer</th><th>Issued</th><th>Due</th><th>Status</th><th className="text-right">Total</th><th className="text-right">Balance</th></tr></thead>
          <tbody>{list.map((i) => (
            <tr key={i.id}>
              <td><Link href={`/invoices/${i.id}`} className="font-medium hover:text-brand">{i.number}</Link></td>
              <td><Link href={`/customers/${i.customerId}`} className="hover:text-brand">{i.customer.name}</Link></td>
              <td>{fmtDate(i.issueDate)}</td><td className={i.status === "OVERDUE" ? "text-[#C42B2B]" : ""}>{fmtDate(i.dueDate)}</td>
              <td><StatusBadge s={i.status} /></td><td className="text-right">{inr(i.total)}</td><td className="text-right font-semibold">{inr(i.total - i.paid)}</td>
            </tr>))}</tbody>
        </table></div>
      </Card>
    </>
  );
}
