import Link from "next/link";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { Plus, LayoutGrid, List } from "lucide-react";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { inr, fmtDate } from "@/lib/format";
import { PageHeader, StatusBadge, Card, Avatar, SearchBox } from "@/components/ui";

const STAGES = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "WON", "LOST"] as const;

export default async function Leads({ searchParams }: { searchParams: Promise<{ q?: string; view?: string }> }) {
  const { company } = await requireUser();
  const { q, view = "board" } = await searchParams;
  const leads = await db.query.leads.findMany({
    where: and(eq(t.leads.companyId, company.id), q ? or(ilike(t.leads.name, `%${q}%`), ilike(t.leads.businessName, `%${q}%`), ilike(t.leads.phone, `%${q}%`)) : undefined),
    with: { owner: true }, orderBy: [desc(t.leads.createdAt)],
  });
  const totals = Object.fromEntries(STAGES.map((s) => [s, leads.filter((l) => l.status === s)]));
  const pipeline = leads.filter((l) => !["WON", "LOST"].includes(l.status)).reduce((s, l) => s + l.value, 0);
  const won = totals.WON.length, lost = totals.LOST.length;
  return (
    <>
      <PageHeader title="Leads" crumbs={["Sales", "Leads"]}>
        <form><SearchBox defaultValue={q} placeholder="Search leads…" /><input type="hidden" name="view" value={view} /></form>
        <Link href={`/leads?view=board${q ? `&q=${q}` : ""}`} className={view === "board" ? "icon-btn-dark" : "icon-btn"}><LayoutGrid size={16} /></Link>
        <Link href={`/leads?view=list${q ? `&q=${q}` : ""}`} className={view === "list" ? "icon-btn-dark" : "icon-btn"}><List size={16} /></Link>
        <Link href="/leads/new" className="pill-primary"><Plus size={16} /> New lead</Link>
      </PageHeader>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        <div className="card"><div className="text-sm text-ink-soft">Open pipeline</div><div className="text-2xl font-semibold mt-1">{inr(pipeline, { compact: true })}</div></div>
        <div className="card"><div className="text-sm text-ink-soft">Open leads</div><div className="text-2xl font-semibold mt-1">{leads.length - won - lost}</div></div>
        <div className="card"><div className="text-sm text-ink-soft">Won</div><div className="text-2xl font-semibold mt-1 text-[#178A4C]">{won}</div></div>
        <div className="card"><div className="text-sm text-ink-soft">Win rate</div><div className="text-2xl font-semibold mt-1">{won + lost ? Math.round((won / (won + lost)) * 100) : 0}%</div></div>
      </div>
      {view === "board" ? (
        <div className="grid gap-3 overflow-x-auto pb-2" style={{ gridTemplateColumns: `repeat(${STAGES.length}, minmax(220px, 1fr))` }}>
          {STAGES.map((s) => (
            <div key={s} className="rounded-[22px] bg-[#E7E9EC] p-2.5">
              <div className="flex items-center justify-between px-2 py-1.5 mb-1">
                <StatusBadge s={s} />
                <span className="text-xs text-ink-soft">{totals[s].length} · {inr(totals[s].reduce((a, l) => a + l.value, 0), { compact: true })}</span>
              </div>
              <div className="space-y-2">
                {totals[s].map((l) => (
                  <Link key={l.id} href={`/leads/${l.id}`} className="block rounded-2xl bg-white p-3 hover:shadow-md transition">
                    <div className="text-sm font-medium">{l.businessName ?? l.name}</div>
                    <div className="text-[11px] text-ink-mute">{l.name} · {l.city ?? "—"}</div>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-sm font-semibold">{inr(l.value, { compact: true })}</span>
                      <span className="text-[10px] rounded-full bg-[#F1F2F4] px-2 py-0.5">{l.source}</span>
                    </div>
                    {l.nextFollowUp && <div className={`text-[11px] mt-1.5 ${l.nextFollowUp < new Date() ? "text-[#C42B2B]" : "text-ink-mute"}`}>Follow up {fmtDate(l.nextFollowUp)}</div>}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Card>
          <div className="overflow-x-auto -mx-5 -my-2">
            <table className="tbl">
              <thead><tr><th>Lead</th><th>Phone</th><th>City</th><th>Source</th><th>Owner</th><th>Status</th><th>Follow-up</th><th className="text-right">Value</th></tr></thead>
              <tbody>{leads.map((l) => (
                <tr key={l.id}>
                  <td><Link href={`/leads/${l.id}`} className="font-medium hover:text-brand">{l.businessName ?? l.name}</Link><div className="text-[11px] text-ink-mute">{l.name}</div></td>
                  <td>{l.phone}</td><td>{l.city}</td><td>{l.source}</td>
                  <td><span className="flex items-center gap-2">{l.owner && <Avatar name={l.owner.name} size={26} />}{l.owner?.name ?? "—"}</span></td>
                  <td><StatusBadge s={l.status} /></td><td>{fmtDate(l.nextFollowUp)}</td><td className="text-right font-semibold">{inr(l.value)}</td>
                </tr>))}</tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}
