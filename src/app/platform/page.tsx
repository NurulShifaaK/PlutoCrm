import Link from "next/link";
import { sql } from "drizzle-orm";
import { Plus, MessageCircle, RefreshCw, ArrowRight } from "lucide-react";
import { db, t } from "@/db";
import { requireSuperAdmin } from "@/lib/auth";
import { inr, fmtDate } from "@/lib/format";
import { REMIND_DAYS } from "@/lib/subscription";
import { Card, PageHeader } from "@/components/ui";
import { AccessBadge } from "@/components/AccessBadge";
import { businessRows, reminderText, waLink } from "./businessRows";

export const dynamic = "force-dynamic";

export default async function PlatformDashboard() {
  await requireSuperAdmin();
  const rows = (await businessRows()).filter((r) => !r.own);
  const [m] = await db.select({
    month: sql<number>`coalesce(sum(case when status = 'PAID' then greatest(amount_paid, total) when status = 'PARTIAL' then amount_paid else 0 end) filter (where paid_at >= date_trunc('month', now() at time zone 'Asia/Kolkata')),0)::float`,
    year: sql<number>`coalesce(sum(case when status = 'PAID' then greatest(amount_paid, total) when status = 'PARTIAL' then amount_paid else 0 end) filter (where paid_at >= date_trunc('year', now() at time zone 'Asia/Kolkata')),0)::float`,
    due: sql<number>`coalesce(sum(case when status = 'UNPAID' then total when status = 'PARTIAL' then total - amount_paid else 0 end),0)::float`,
    dueCount: sql<number>`count(*) filter (where status in ('UNPAID','PARTIAL'))::int`,
  }).from(t.platformInvoices);
  const count = (s: string[]) => rows.filter((r) => s.includes(r.access.status)).length;
  const attention = rows.filter((r) => ["EXPIRING", "READ_ONLY", "BLOCKED"].includes(r.access.status))
    .sort((a, b) => (a.access.validUntil?.getTime() ?? 0) - (b.access.validUntil?.getTime() ?? 0));
  const recent = rows.slice(0, 5);

  return (
    <>
      <PageHeader title="Dashboard" crumbs={["Platform", "Dashboard"]}>
        <Link href="/platform/invoices/new" className="pill-ghost">New receipt</Link>
        <Link href="/platform/businesses/new" className="pill-primary"><Plus size={16} /> New business</Link>
      </PageHeader>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <div className="card-dark"><div className="text-sm text-white/70">Businesses</div><div className="text-3xl font-semibold mt-1">{rows.length}</div><div className="text-xs text-white/60">{count(["ACTIVE", "LIFETIME", "EXPIRING"])} working · {count(["LIFETIME"])} lifetime</div></div>
        <div className="card"><div className="text-sm text-ink-soft">Received this month</div><div className="text-3xl font-semibold mt-1 text-[#178A4C]">{inr(m.month)}</div><div className="text-xs text-ink-mute">This year {inr(m.year)}</div></div>
        <div className="card"><div className="text-sm text-ink-soft">Payment due</div><div className="text-3xl font-semibold mt-1 text-[#C42B2B]">{inr(m.due)}</div><div className="text-xs text-ink-mute">{m.dueCount} receipt{m.dueCount === 1 ? "" : "s"} unpaid</div></div>
        <div className="card"><div className="text-sm text-ink-soft">Need attention</div><div className="text-3xl font-semibold mt-1">{attention.length}</div><div className="text-xs text-ink-mute">{count(["EXPIRING"])} expiring · {count(["READ_ONLY"])} read-only · {count(["BLOCKED"])} blocked</div></div>
      </div>

      <div className="grid xl:grid-cols-[1.5fr_1fr] gap-4">
        <Card title={`Renewals – expiring in ${REMIND_DAYS} days or expired`}>
          {attention.length === 0 ? <div className="text-sm text-ink-mute py-6 text-center">All good – no business is expiring in the next {REMIND_DAYS} days.</div> : (
            <div className="divide-y divide-line">
              {attention.map((r) => (
                <div key={r.c.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="flex-1 min-w-[180px]">
                    <Link href={`/platform/businesses/${r.c.id}`} className="font-medium hover:text-brand">{r.c.name}</Link>
                    <div className="text-xs text-ink-mute">
                      {r.access.status === "EXPIRING" && <>Ends {fmtDate(r.access.validUntil)} · {r.access.daysLeft! <= 0 ? "today" : `${r.access.daysLeft} days left`}</>}
                      {r.access.status === "READ_ONLY" && <>Expired {fmtDate(r.access.validUntil)} · blocks on {fmtDate(r.access.blockOn)}</>}
                      {r.access.status === "BLOCKED" && <>Blocked since {fmtDate(r.access.blockOn)}</>}
                    </div>
                  </div>
                  <AccessBadge s={r.access.status} />
                  <a href={waLink(r.c.phone, reminderText(r.c.name, r.admin, r.access.validUntil, r.access.status))} target="_blank" rel="noreferrer" className="pill-ghost h-9 text-xs"><MessageCircle size={14} /> Remind</a>
                  <Link href={`/platform/businesses/${r.c.id}#renew`} className="pill-dark h-9 text-xs"><RefreshCw size={14} /> Renew</Link>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card title="Newest businesses" action={<Link href="/platform/businesses" className="text-sm text-brand inline-flex items-center gap-1">All <ArrowRight size={14} /></Link>}>
          {recent.length === 0 ? <div className="text-sm text-ink-mute py-6 text-center">No businesses yet. <Link href="/platform/businesses/new" className="text-brand">Create the first one</Link>.</div> : (
            <div className="divide-y divide-line">
              {recent.map((r) => (
                <Link key={r.c.id} href={`/platform/businesses/${r.c.id}`} className="flex items-center gap-3 py-3 hover:text-brand">
                  <div className="flex-1"><div className="font-medium">{r.c.name}</div><div className="text-xs text-ink-mute">{r.users} user{r.users === 1 ? "" : "s"} · {r.access.validUntil ? `till ${fmtDate(r.access.validUntil)}` : "lifetime"}</div></div>
                  <AccessBadge s={r.access.status} />
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
