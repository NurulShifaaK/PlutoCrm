import Link from "next/link";
import { and, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { ArrowUpRight, Download, Printer, SlidersHorizontal, X, ChevronDown, AlertTriangle, ShieldAlert, Clock } from "lucide-react";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { inr, fmtDate, startOfTodayIST, startOfMonthIST, monthIST, fmtTime } from "@/lib/format";
import { Card, PageHeader, StatusBadge, Avatar } from "@/components/ui";
import { HeatGrid, StripedBars, Gauge } from "@/components/charts";

export const dynamic = "force-dynamic";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const { company } = await requireUser();
  const C = company.id;
  const range = (await searchParams).range === "month" ? "month" : "week";
  const now = new Date();
  const today = startOfTodayIST();
  const yesterday = new Date(today.getTime() - 86400000);
  const rangeStart = range === "week" ? new Date(today.getTime() - 6 * 86400000) : new Date(today.getTime() - 29 * 86400000);
  const prevStart = new Date(rangeStart.getTime() - (range === "week" ? 7 : 30) * 86400000);
  const monthStart = startOfMonthIST();

  const sumOrders = async (from: Date, to?: Date) => {
    const [r] = await db.select({ v: sql<number>`coalesce(sum(${t.orders.total}),0)::float`, n: sql<number>`count(*)::int` }).from(t.orders)
      .where(and(eq(t.orders.companyId, C), gte(t.orders.createdAt, from), to ? lt(t.orders.createdAt, to) : undefined, sql`${t.orders.status} <> 'CANCELLED'`));
    return r;
  };
  const [todayS, yestS, rangeS, prevS, monthS] = await Promise.all([sumOrders(today), sumOrders(yesterday, today), sumOrders(rangeStart), sumOrders(prevStart, rangeStart), sumOrders(monthStart)]);

  // Heat grid: category x weekday (last 7 days)
  const weekStart = new Date(today.getTime() - 6 * 86400000);
  const heat = await db.select({
    cat: t.products.category, dow: sql<number>`extract(dow from ${t.orders.createdAt} at time zone 'Asia/Kolkata')::int`,
    v: sql<number>`sum(${t.orderItems.lineTotal})::float`,
  }).from(t.orderItems).innerJoin(t.orders, eq(t.orders.id, t.orderItems.orderId)).innerJoin(t.products, eq(t.products.id, t.orderItems.productId))
    .where(and(eq(t.orders.companyId, C), gte(t.orders.createdAt, weekStart))).groupBy(t.products.category, sql`2`);
  const cats = ["Snacks", "Beverages", "Grocery", "Sweets"].filter((c) => heat.some((h) => h.cat === c)).slice(0, 3);
  const vals = heat.map((h) => h.v).sort((a, b) => a - b);
  const q = (p: number) => vals[Math.floor(p * (vals.length - 1))] ?? 0;
  const level = (v: number) => (v <= 0 ? 0 : v < q(0.25) ? 1 : v < q(0.5) ? 2 : v < q(0.8) ? 3 : 4);
  const heatRows = cats.map((c) => ({ label: c, cells: [0, 1, 2, 3, 4, 5, 6].map((d) => level(heat.find((h) => h.cat === c && h.dow === d)?.v ?? 0)) }));
  const weekTotal = heat.reduce((s, h) => s + h.v, 0);

  // Sales by rep (range)
  const byRep = await db.select({ name: t.users.name, v: sql<number>`coalesce(sum(${t.orders.total}),0)::float` }).from(t.orders)
    .innerJoin(t.users, eq(t.users.id, t.orders.repId)).where(and(eq(t.orders.companyId, C), gte(t.orders.createdAt, rangeStart)))
    .groupBy(t.users.name).orderBy(desc(sql`2`)).limit(6);
  const growth = prevS.v ? ((rangeS.v - prevS.v) / prevS.v) * 100 : 0;

  // Target achievement
  const [tg] = await db.select({ v: sql<number>`coalesce(sum(${t.targets.salesAmount}),0)::float` }).from(t.targets).where(and(eq(t.targets.companyId, C), eq(t.targets.month, monthIST())));
  const targetPct = tg.v ? (monthS.v / tg.v) * 100 : 0;
  const dayOfMonth = Number(monthIST() && new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", day: "numeric" }).format(now));
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const pacePct = (dayOfMonth / daysInMonth) * 100;

  // Collections & risk
  const [outstanding] = await db.select({ v: sql<number>`coalesce(sum(${t.invoices.total} - ${t.invoices.paid}),0)::float`, n: sql<number>`count(*)::int` })
    .from(t.invoices).where(and(eq(t.invoices.companyId, C), eq(t.invoices.status, "OVERDUE")));
  const cutoff = new Date(now.getTime() - company.inactiveDays * 86400000);
  const [atRisk] = await db.select({ n: sql<number>`count(*)::int` }).from(t.customers).where(and(eq(t.customers.companyId, C), lt(t.customers.lastOrderAt, cutoff)));
  const [flagged] = await db.select({ n: sql<number>`count(*)::int` }).from(t.visits).where(and(eq(t.visits.companyId, C), eq(t.visits.flagged, true), gte(t.visits.checkInAt, weekStart)));

  // Today's field status
  const reps = await db.query.users.findMany({ where: and(eq(t.users.companyId, C), eq(t.users.role, "REP"), eq(t.users.active, true)) });
  const todayVisits = await db.select({ repId: t.visits.repId, n: sql<number>`count(*)::int`, orders: sql<number>`count(*) filter (where ${t.visits.outcome} = 'ORDER')::int` })
    .from(t.visits).where(and(eq(t.visits.companyId, C), gte(t.visits.checkInAt, today))).groupBy(t.visits.repId);
  const todayOrdersByRep = await db.select({ repId: t.orders.repId, v: sql<number>`sum(${t.orders.total})::float` }).from(t.orders)
    .where(and(eq(t.orders.companyId, C), gte(t.orders.createdAt, today))).groupBy(t.orders.repId);
  const att = await db.query.attendances.findMany({ where: and(eq(t.attendances.companyId, C), inArray(t.attendances.userId, reps.map((r) => r.id).concat("x")), eq(t.attendances.date, new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now))) });

  const recentOrders = await db.query.orders.findMany({ where: eq(t.orders.companyId, C), with: { customer: true, rep: true }, orderBy: [desc(t.orders.createdAt)], limit: 6 });
  const dueTasks = await db.query.tasks.findMany({ where: and(eq(t.tasks.companyId, C), eq(t.tasks.status, "OPEN")), with: { assignee: true }, orderBy: [t.tasks.dueAt], limit: 5 });

  const todayChange = yestS.v ? ((todayS.v - yestS.v) / yestS.v) * 100 : 0;

  return (
    <>
      <PageHeader title="Sales Overview" crumbs={["Overview", "All Reports"]}>
        <Link href={`/?range=${range === "week" ? "month" : "week"}`} className="pill-ghost">{range === "week" ? "Last 7 days" : "Last 30 days"} <ChevronDown size={15} /></Link>
        <a href="/api/export/orders" className="pill-ghost">Export <Download size={15} /></a>
        <Link href="/reports" className="pill-ghost">Filter <SlidersHorizontal size={15} /></Link>
      </PageHeader>

      <div className="grid grid-cols-12 gap-4">
        {/* Category heat grid */}
        <Card className="col-span-12 xl:col-span-5" title="Category Breakdown" action={<span className="pill-ghost h-9 text-xs">Weekly <ChevronDown size={14} /></span>} href="/reports">
          <div className="flex items-start justify-between mb-5">
            <div className="text-[34px] font-semibold tracking-tight">{inr(weekTotal, { compact: true })}</div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px] text-ink-mute mt-2">
              <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full stripe-sky inline-block" />Low</span>
              <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-brand inline-block" />Medium</span>
              <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-brand-navy inline-block" />High</span>
              <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-ink inline-block" />Top</span>
            </div>
          </div>
          <HeatGrid rows={heatRows} cols={["S", "M", "T", "W", "T", "F", "S"]} />
        </Card>

        <div className="col-span-12 xl:col-span-7 grid grid-cols-2 gap-4">
          {/* Insights dark card */}
          <div className="card-dark col-span-2 relative overflow-hidden min-h-[150px]">
            <div className="absolute right-0 top-0 h-full w-1/2 opacity-60" style={{ background: "radial-gradient(60% 80% at 70% 30%, rgba(255,255,255,.18), transparent 70%)" }} />
            <div className="relative flex h-full flex-col justify-between gap-6">
              <div className="text-[22px] leading-snug max-w-sm">Pluto <b className="font-semibold">AI Insights</b><br /><span className="text-white/70 text-[17px]">{atRisk.n} shops going quiet · {outstanding.n} overdue invoices</span></div>
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 text-sm">
                  <span className="rounded-full bg-[#2EE58B] text-ink text-xs font-semibold px-2 py-0.5">{inr(outstanding.v, { compact: true })}</span>
                  <span className="text-white/80">to collect</span>
                </div>
                <div className="flex items-center gap-2">
                  <Link href="/customers?filter=at-risk" className="pill-primary">View shops</Link>
                  <Link href="/invoices?status=OVERDUE" className="icon-btn border-0 bg-brand text-white hover:bg-brand-dark"><ArrowUpRight size={16} /></Link>
                </div>
              </div>
            </div>
          </div>
          {/* Today */}
          <div className="card flex flex-col justify-between">
            <div className="flex items-center gap-3">
              <span className="icon-btn h-11 w-11"><Clock size={18} /></span>
              <div className="text-sm leading-tight text-ink-soft">Today<br />Sales</div>
            </div>
            <div className="text-[30px] font-semibold tracking-tight mt-4">{inr(todayS.v)}</div>
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-line text-sm">
              <span className={todayChange >= 0 ? "text-[#178A4C]" : "text-[#C42B2B]"}>{todayChange >= 0 ? "+" : ""}{todayChange.toFixed(0)}% vs yesterday</span>
              <span className="text-ink-mute">{todayS.n} orders</span>
            </div>
          </div>
          {/* Report card */}
          <div className="rounded-[22px] bg-ink text-white p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <Link href="/reports" className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/15"><X size={15} /></Link>
              <div className="flex gap-2">
                <a href="/api/export/orders" className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink"><Printer size={15} /></a>
                <Link href="/reports" className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink"><ArrowUpRight size={15} /></Link>
              </div>
            </div>
            <div>
              <span className="inline-block rounded-full bg-white/15 text-[11px] px-2.5 py-1 mt-6">Track and export</span>
              <div className="text-[22px] font-medium mt-2">Daily Sales Report</div>
            </div>
          </div>
        </div>

        {/* Sales by rep */}
        <Card className="col-span-12 xl:col-span-8" title="Sales by Salesman" action={<><Link href={`/?range=${range === "week" ? "month" : "week"}`} className="pill-ghost h-9 text-xs">Sort by {range === "week" ? "Week" : "Month"} <ChevronDown size={14} /></Link><Link href="/reports" className="pill-ghost h-9 text-xs">All Reps</Link></>}>
          <div className="grid md:grid-cols-[220px_1fr] gap-6 items-end">
            <div>
              <span className="pill-dark h-8 text-xs">{range === "week" ? "7 Days" : "30 Days"}</span>
              <div className="text-[30px] font-semibold tracking-tight mt-3">{inr(rangeS.v, { compact: true })}</div>
              <div className="text-sm text-ink-soft">{rangeS.n} orders from the field</div>
              <div className={`text-[30px] font-semibold mt-6 ${growth >= 0 ? "text-brand" : "text-[#C42B2B]"}`}>{growth >= 0 ? "+" : ""}{growth.toFixed(1)}%</div>
              <div className="text-sm text-ink-soft">vs previous {range === "week" ? "week" : "30 days"}</div>
            </div>
            <StripedBars data={byRep.map((r) => ({ label: r.name.split(" ")[0], value: r.v }))} height={220} />
          </div>
        </Card>

        {/* Target gauge */}
        <Card className="col-span-12 md:col-span-6 xl:col-span-4" title="Monthly Target" href="/targets">
          <div className="flex gap-4 text-[11px] text-ink-soft mb-3">
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-brand inline-block" />Achieved {inr(monthS.v, { compact: true })}</span>
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-[#E6E8EC] inline-block" />Target {inr(tg.v, { compact: true })}</span>
          </div>
          <Gauge value={targetPct} label="of this month’s target" />
          <div className="mt-4 rounded-full bg-[#F4F5F7] px-3 py-2 text-[11px] text-ink-soft flex justify-between">
            <span>Month is <b className="text-ink">{pacePct.toFixed(0)}%</b> done</span>
            <span className={targetPct >= pacePct ? "text-[#178A4C] font-semibold" : "text-[#C42B2B] font-semibold"}>{targetPct >= pacePct ? "On track" : "Behind pace"}</span>
          </div>
        </Card>

        {/* Field today */}
        <Card className="col-span-12 md:col-span-6 xl:col-span-5" title="Field Team Today" href="/field/map">
          <div className="space-y-3">
            {reps.map((r) => {
              const v = todayVisits.find((x) => x.repId === r.id);
              const s = todayOrdersByRep.find((x) => x.repId === r.id);
              const a = att.find((x) => x.userId === r.id);
              return (
                <div key={r.id} className="flex items-center gap-3">
                  <Avatar name={r.name} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{r.name}</div>
                    <div className="text-[11px] text-ink-mute">{a ? `Started ${fmtTime(a.startAt)} · ${v?.n ?? 0} visits · ${v?.orders ?? 0} orders` : "Not started yet"}</div>
                  </div>
                  <div className="text-sm font-semibold">{inr(s?.v ?? 0, { compact: true })}</div>
                  <span className={`h-2.5 w-2.5 rounded-full ${a ? "bg-[#22A35A]" : "bg-[#E04848]"}`} />
                </div>
              );
            })}
          </div>
        </Card>

        {/* Alerts */}
        <Card className="col-span-12 md:col-span-6 xl:col-span-3" title="Alerts">
          <div className="space-y-3 text-sm">
            <Link href="/field/visits?flagged=1" className="flex items-center gap-3 rounded-2xl bg-[#FDF0F0] p-3"><ShieldAlert size={18} className="text-[#C42B2B]" /><span className="flex-1">Suspicious visits this week</span><b>{flagged.n}</b></Link>
            <Link href="/invoices?status=OVERDUE" className="flex items-center gap-3 rounded-2xl bg-[#FFF6E5] p-3"><AlertTriangle size={18} className="text-[#A86A00]" /><span className="flex-1">Overdue invoices</span><b>{outstanding.n}</b></Link>
            <Link href="/customers?filter=at-risk" className="flex items-center gap-3 rounded-2xl bg-brand-soft p-3"><Clock size={18} className="text-brand" /><span className="flex-1">Shops not ordering ({company.inactiveDays}+ days)</span><b>{atRisk.n}</b></Link>
          </div>
        </Card>

        {/* Tasks */}
        <Card className="col-span-12 md:col-span-6 xl:col-span-4" title="Follow-ups Due" href="/tasks">
          <div className="space-y-3">
            {dueTasks.map((tk) => (
              <div key={tk.id} className="flex items-start gap-3">
                <span className={`mt-1.5 h-2 w-2 rounded-full ${tk.dueAt && tk.dueAt < now ? "bg-[#E04848]" : "bg-brand"}`} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm truncate">{tk.title}</div>
                  <div className="text-[11px] text-ink-mute">{tk.assignee?.name ?? "Unassigned"} · {fmtDate(tk.dueAt)}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Recent orders */}
        <Card className="col-span-12" title="Recent Orders" href="/orders">
          <div className="overflow-x-auto -mx-5">
            <table className="tbl">
              <thead><tr><th>Order</th><th>Customer</th><th>Salesman</th><th>Source</th><th>Status</th><th className="text-right">Amount</th></tr></thead>
              <tbody>
                {recentOrders.map((o) => (
                  <tr key={o.id}>
                    <td><Link className="font-medium hover:text-brand" href={`/orders/${o.id}`}>{o.number}</Link><div className="text-[11px] text-ink-mute">{fmtDate(o.createdAt)}</div></td>
                    <td>{o.customer.name}<div className="text-[11px] text-ink-mute">{o.customer.city}</div></td>
                    <td>{o.rep?.name ?? "Office"}</td>
                    <td><StatusBadge s={o.source} /></td>
                    <td><StatusBadge s={o.status} /></td>
                    <td className="text-right font-semibold">{inr(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  );
}
