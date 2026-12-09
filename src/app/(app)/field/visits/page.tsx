import Link from "next/link";
import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { fmtDateTime, todayIST } from "@/lib/format";
import { Card, PageHeader, StatusBadge, Badge, Tabs } from "@/components/ui";

export default async function Visits({ searchParams }: { searchParams: Promise<{ flagged?: string; repId?: string; date?: string }> }) {
  const { company } = await requireUser();
  const sp = await searchParams;
  const date = sp.date ?? "";
  const from = date ? new Date(`${date}T00:00:00+05:30`) : new Date(Date.now() - 14 * 86400000);
  const to = date ? new Date(from.getTime() + 86400000) : undefined;
  const where = and(eq(t.visits.companyId, company.id), gte(t.visits.checkInAt, from), to ? lt(t.visits.checkInAt, to) : undefined,
    sp.flagged ? eq(t.visits.flagged, true) : undefined, sp.repId ? eq(t.visits.repId, sp.repId) : undefined);
  const visits = await db.query.visits.findMany({ where, with: { rep: true, customer: true }, orderBy: [desc(t.visits.checkInAt)], limit: 300 });
  const reps = await db.query.users.findMany({ where: and(eq(t.users.companyId, company.id), eq(t.users.role, "REP")) });
  const [s] = await db.select({
    n: sql<number>`count(*)::int`, prod: sql<number>`count(*) filter (where ${t.visits.outcome} = 'ORDER')::int`,
    fl: sql<number>`count(*) filter (where ${t.visits.flagged})::int`, avgMin: sql<number>`coalesce(avg(extract(epoch from (${t.visits.checkOutAt} - ${t.visits.checkInAt}))/60),0)::float`,
  }).from(t.visits).where(where);
  return (
    <>
      <PageHeader title="Visits" crumbs={["Field", "Visits"]}>
        <form className="flex gap-2">
          <input type="date" name="date" defaultValue={date} max={todayIST()} className="input h-10 rounded-full w-44" />
          <select name="repId" defaultValue={sp.repId ?? ""} className="input h-10 rounded-full w-48"><option value="">All salesmen</option>{reps.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
          {sp.flagged && <input type="hidden" name="flagged" value="1" />}
          <button className="pill-dark">Filter</button>
        </form>
      </PageHeader>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <div className="card"><div className="text-sm text-ink-soft">Visits</div><div className="text-2xl font-semibold mt-1">{s.n}</div></div>
        <div className="card"><div className="text-sm text-ink-soft">Productive (with order)</div><div className="text-2xl font-semibold mt-1">{s.n ? Math.round((s.prod / s.n) * 100) : 0}%</div></div>
        <div className="card"><div className="text-sm text-ink-soft">Avg time in shop</div><div className="text-2xl font-semibold mt-1">{s.avgMin.toFixed(0)} min</div></div>
        <div className="card"><div className="text-sm text-ink-soft">Flagged</div><div className="text-2xl font-semibold mt-1 text-[#C42B2B]">{s.fl}</div></div>
      </div>
      <Tabs active={sp.flagged ? "Flagged only" : "All visits"} items={[{ href: `/field/visits${sp.repId ? `?repId=${sp.repId}` : ""}`, label: "All visits" }, { href: `/field/visits?flagged=1${sp.repId ? `&repId=${sp.repId}` : ""}`, label: "Flagged only" }]} />
      <Card>
        <div className="overflow-x-auto -mx-5 -my-2"><table className="tbl">
          <thead><tr><th>When</th><th>Salesman</th><th>Shop</th><th>Outcome</th><th>Distance</th><th>GPS check</th><th>Photo</th></tr></thead>
          <tbody>{visits.map((v) => (
            <tr key={v.id} className={v.flagged ? "bg-[#FFF7F7]" : ""}>
              <td>{fmtDateTime(v.checkInAt)}<div className="text-[11px] text-ink-mute">{v.checkOutAt ? `${Math.round((v.checkOutAt.getTime() - v.checkInAt.getTime()) / 60000)} min` : "in shop"}</div></td>
              <td>{v.rep.name}</td>
              <td><Link href={`/customers/${v.customerId}`} className="hover:text-brand">{v.customer.name}</Link><div className="text-[11px] text-ink-mute">{v.customer.city}</div></td>
              <td><StatusBadge s={v.outcome} />{v.noOrderReason && <div className="text-[11px] text-ink-mute mt-0.5">{v.noOrderReason}</div>}</td>
              <td>{v.distanceM != null ? `${Math.round(v.distanceM)} m` : "—"}</td>
              <td>{v.flagged ? <><Badge tone="red">Flagged</Badge><div className="text-[11px] text-[#C42B2B] mt-0.5 max-w-[220px]">{v.flagReason}</div></> : <Badge tone="green">OK</Badge>}</td>
              <td>{v.photo ? <a href={v.photo} target="_blank"><img src={v.photo} alt="" className="h-10 w-10 rounded-lg object-cover" /></a> : <span className="text-ink-mute">—</span>}</td>
            </tr>))}</tbody>
        </table></div>
        {!visits.length && <div className="text-center text-sm text-ink-mute py-10">No visits for this filter.</div>}
      </Card>
    </>
  );
}
