import { and, desc, eq, gte, sql } from "drizzle-orm";
import { Download } from "lucide-react";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { inr, num } from "@/lib/format";
import { Card, PageHeader } from "@/components/ui";
import { AreaChart, BarList, StripedBars } from "@/components/charts";

export default async function Reports({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const { company } = await requireUser();
  const days = Number((await searchParams).days ?? 90);
  const from = new Date(Date.now() - days * 86400000);
  const C = company.id;
  const monthly = await db.select({ m: sql<string>`to_char(${t.orders.createdAt} at time zone 'Asia/Kolkata', 'Mon')`, k: sql<string>`to_char(${t.orders.createdAt} at time zone 'Asia/Kolkata', 'YYYY-MM')`, v: sql<number>`sum(${t.orders.total})::float` })
    .from(t.orders).where(and(eq(t.orders.companyId, C), gte(t.orders.createdAt, new Date(Date.now() - 180 * 86400000)))).groupBy(sql`1`, sql`2`).orderBy(sql`2`);
  const byProduct = await db.select({ name: t.products.name, v: sql<number>`sum(${t.orderItems.lineTotal})::float` }).from(t.orderItems)
    .innerJoin(t.orders, eq(t.orders.id, t.orderItems.orderId)).innerJoin(t.products, eq(t.products.id, t.orderItems.productId))
    .where(and(eq(t.orders.companyId, C), gte(t.orders.createdAt, from))).groupBy(t.products.name).orderBy(desc(sql`2`)).limit(8);
  const byCity = await db.select({ name: t.customers.city, v: sql<number>`sum(${t.orders.total})::float` }).from(t.orders)
    .innerJoin(t.customers, eq(t.customers.id, t.orders.customerId)).where(and(eq(t.orders.companyId, C), gte(t.orders.createdAt, from))).groupBy(t.customers.city).orderBy(desc(sql`2`)).limit(10);
  const reps = await db.execute<{ name: string; sales: number; orders: number; visits: number; productive: number; flagged: number; shops: number }>(sql`
    select u.name,
      coalesce((select sum(o.total) from orders o where o.rep_id = u.id and o.created_at >= ${from}),0)::float as sales,
      coalesce((select count(*) from orders o where o.rep_id = u.id and o.created_at >= ${from}),0)::int as orders,
      coalesce((select count(*) from visits v where v.rep_id = u.id and v.check_in_at >= ${from}),0)::int as visits,
      coalesce((select count(*) from visits v where v.rep_id = u.id and v.check_in_at >= ${from} and v.outcome = 'ORDER'),0)::int as productive,
      coalesce((select count(*) from visits v where v.rep_id = u.id and v.check_in_at >= ${from} and v.flagged),0)::int as flagged,
      coalesce((select count(distinct o.customer_id) from orders o where o.rep_id = u.id and o.created_at >= ${from}),0)::int as shops
    from users u where u.company_id = ${C} and u.role = 'REP' order by sales desc`);
  const noOrder = await db.select({ name: t.visits.noOrderReason, v: sql<number>`count(*)::int` }).from(t.visits)
    .where(and(eq(t.visits.companyId, C), gte(t.visits.checkInAt, from), eq(t.visits.outcome, "NO_ORDER"))).groupBy(t.visits.noOrderReason).orderBy(desc(sql`2`));
  const [col] = await db.select({ billed: sql<number>`coalesce(sum(${t.invoices.total}),0)::float`, paid: sql<number>`coalesce(sum(${t.invoices.paid}),0)::float` }).from(t.invoices).where(and(eq(t.invoices.companyId, C), gte(t.invoices.issueDate, from)));
  return (
    <>
      <PageHeader title="Reports" crumbs={["Insights", "Reports", `Last ${days} days`]}>
        {[30, 90, 180].map((d) => <a key={d} href={`/reports?days=${d}`} className={d === days ? "pill-dark" : "pill-ghost"}>{d} days</a>)}
        <a href="/api/export/orders" className="pill-ghost"><Download size={15} /> Orders CSV</a>
        <a href="/api/export/invoices" className="pill-ghost"><Download size={15} /> Invoices CSV</a>
      </PageHeader>
      <div className="grid grid-cols-12 gap-4">
        <Card className="col-span-12 xl:col-span-8" title="Monthly sales"><AreaChart data={monthly.map((m) => ({ label: m.m, value: m.v }))} height={240} /></Card>
        <Card className="col-span-12 xl:col-span-4" title="Collection efficiency">
          <div className="text-[40px] font-semibold tracking-tight">{col.billed ? Math.round((col.paid / col.billed) * 100) : 0}%</div>
          <div className="text-sm text-ink-soft">{inr(col.paid, { compact: true })} collected of {inr(col.billed, { compact: true })} billed</div>
          <div className="mt-6"><StripedBars height={130} data={[{ label: "Billed", value: col.billed, style: "dark" }, { label: "Collected", value: col.paid, style: "blue" }, { label: "Pending", value: col.billed - col.paid, style: "sky" }]} /></div>
        </Card>
        <Card className="col-span-12" title="Salesman performance">
          <div className="overflow-x-auto -mx-5 -my-2"><table className="tbl">
            <thead><tr><th>Salesman</th><th className="text-right">Sales</th><th className="text-right">Orders</th><th className="text-right">Avg order</th><th className="text-right">Visits</th><th className="text-right">Strike rate</th><th className="text-right">Shops billed</th><th className="text-right">Flagged</th></tr></thead>
            <tbody>{reps.rows.map((r) => <tr key={r.name}><td className="font-medium">{r.name}</td><td className="text-right font-semibold">{inr(r.sales)}</td><td className="text-right">{num(r.orders)}</td><td className="text-right">{inr(r.orders ? r.sales / r.orders : 0)}</td><td className="text-right">{num(r.visits)}</td><td className="text-right">{r.visits ? Math.round((r.productive / r.visits) * 100) : 0}%</td><td className="text-right">{r.shops}</td><td className={`text-right ${r.flagged ? "text-[#C42B2B] font-semibold" : ""}`}>{r.flagged}</td></tr>)}</tbody>
          </table></div>
        </Card>
        <Card className="col-span-12 lg:col-span-4" title="Top products"><BarList items={byProduct.map((p) => ({ label: p.name, value: p.v }))} format={(v) => inr(v, { compact: true })} /></Card>
        <Card className="col-span-12 lg:col-span-4" title="Sales by area"><BarList items={byCity.map((p) => ({ label: p.name ?? "—", value: p.v }))} format={(v) => inr(v, { compact: true })} /></Card>
        <Card className="col-span-12 lg:col-span-4" title="Why shops didn’t order"><BarList items={noOrder.map((p) => ({ label: p.name ?? "Not given", value: p.v }))} format={(v) => `${v} visits`} /></Card>
      </div>
    </>
  );
}
