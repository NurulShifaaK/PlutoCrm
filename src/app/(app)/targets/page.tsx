import { and, eq, gte, lt, sql } from "drizzle-orm";
import { db, t } from "@/db";
import { requireFeature } from "@/lib/auth";
import { inr, monthIST, startOfMonthIST } from "@/lib/format";
import { Card, PageHeader, Avatar, Progress, Badge } from "@/components/ui";
import { saveTarget } from "./actions";

export default async function Targets({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { company } = await requireFeature("targets");
  const month = (await searchParams).month ?? monthIST();
  const from = startOfMonthIST(month);
  const to = new Date(from); to.setMonth(to.getMonth() + 1);
  const now = new Date();
  const elapsed = Math.min(1, Math.max(0, (now.getTime() - from.getTime()) / (to.getTime() - from.getTime())));
  const reps = await db.query.users.findMany({ where: and(eq(t.users.companyId, company.id), eq(t.users.role, "REP")) });
  const targets = await db.query.targets.findMany({ where: and(eq(t.targets.companyId, company.id), eq(t.targets.month, month)) });
  const sales = await db.select({ repId: t.orders.repId, v: sql<number>`sum(${t.orders.total})::float` }).from(t.orders)
    .where(and(eq(t.orders.companyId, company.id), gte(t.orders.createdAt, from), lt(t.orders.createdAt, to), sql`${t.orders.status} <> 'CANCELLED'`)).groupBy(t.orders.repId);
  const visits = await db.select({ repId: t.visits.repId, n: sql<number>`count(*)::int` }).from(t.visits)
    .where(and(eq(t.visits.companyId, company.id), gte(t.visits.checkInAt, from), lt(t.visits.checkInAt, to))).groupBy(t.visits.repId);
  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - i, 15); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; });
  return (
    <>
      <PageHeader title="Targets & Incentives" crumbs={["Field", "Targets", month]}>
        <form className="flex gap-2"><select name="month" defaultValue={month} className="input h-10 rounded-full w-40">{months.map((m) => <option key={m}>{m}</option>)}</select><button className="pill-dark">Go</button></form>
      </PageHeader>
      <div className="grid lg:grid-cols-2 gap-4">
        {reps.map((r) => {
          const tg = targets.find((x) => x.userId === r.id);
          const s = sales.find((x) => x.repId === r.id)?.v ?? 0;
          const v = visits.find((x) => x.repId === r.id)?.n ?? 0;
          const pct = tg?.salesAmount ? (s / tg.salesAmount) * 100 : 0;
          const onTrack = pct >= elapsed * 100;
          const incentive = tg && pct >= 100 ? (s * tg.incentivePct) / 100 : tg && pct >= 80 ? (s * tg.incentivePct) / 200 : 0;
          return (
            <Card key={r.id} title={<span className="flex items-center gap-2"><Avatar name={r.name} size={30} />{r.name}</span>} action={tg ? <Badge tone={onTrack ? "green" : "red"}>{onTrack ? "On track" : "Behind"}</Badge> : <Badge>No target</Badge>}>
              <div className="flex items-end justify-between mb-2"><div className="text-2xl font-semibold">{inr(s, { compact: true })}</div><div className="text-sm text-ink-soft">of {inr(tg?.salesAmount ?? 0, { compact: true })} · {pct.toFixed(0)}%</div></div>
              <Progress value={pct} tone={onTrack ? "blue" : "red"} />
              <div className="grid grid-cols-3 gap-2 mt-4 text-sm">
                <div className="rounded-2xl bg-[#F4F5F7] p-2.5"><div className="text-[11px] text-ink-soft">Visits</div><b>{v}</b> / {tg?.visitTarget ?? 0}</div>
                <div className="rounded-2xl bg-[#F4F5F7] p-2.5"><div className="text-[11px] text-ink-soft">Needed / day</div><b>{inr(Math.max(0, ((tg?.salesAmount ?? 0) - s) / Math.max(1, Math.round((1 - elapsed) * 26))), { compact: true })}</b></div>
                <div className="rounded-2xl bg-brand-soft p-2.5"><div className="text-[11px] text-ink-soft">Incentive</div><b className="text-brand">{inr(incentive)}</b></div>
              </div>
              <form action={saveTarget} className="grid grid-cols-4 gap-2 mt-4 items-end">
                <input type="hidden" name="userId" value={r.id} /><input type="hidden" name="month" value={month} />
                <label><span className="label">Sales ₹</span><input name="salesAmount" type="number" defaultValue={tg?.salesAmount ?? 0} className="input h-10" /></label>
                <label><span className="label">Visits</span><input name="visitTarget" type="number" defaultValue={tg?.visitTarget ?? 0} className="input h-10" /></label>
                <label><span className="label">Incentive %</span><input name="incentivePct" type="number" step="0.5" defaultValue={tg?.incentivePct ?? 2} className="input h-10" /></label>
                <button className="pill-dark h-10 justify-center">Save</button>
              </form>
            </Card>
          );
        })}
      </div>
      <p className="text-xs text-ink-mute mt-4">Incentive rule: full % of sales at 100% target, half at 80–99%. Change the rule in <code>src/app/(app)/targets/page.tsx</code>.</p>
    </>
  );
}
