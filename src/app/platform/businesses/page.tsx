import Link from "next/link";
import { Plus } from "lucide-react";
import { requireSuperAdmin } from "@/lib/auth";
import { inr, fmtDate } from "@/lib/format";
import { PLANS, type PlanId } from "@/lib/plans";
import { PERIODS, type Period } from "@/lib/subscription";
import { Card, PageHeader, Badge } from "@/components/ui";
import { AccessBadge } from "@/components/AccessBadge";
import { openAsAdmin } from "../actions";
import { businessRows } from "../businessRows";

export const dynamic = "force-dynamic";

export default async function Businesses({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  await requireSuperAdmin();
  const { s } = await searchParams;
  const all = await businessRows();
  const rows = s ? all.filter((r) => (s === "WORKING" ? ["ACTIVE", "LIFETIME", "EXPIRING"] : [s]).includes(r.access.status)) : all;
  const tabs: [string | undefined, string][] = [[undefined, "All"], ["WORKING", "Working"], ["EXPIRING", "Expiring"], ["READ_ONLY", "Read-only"], ["BLOCKED", "Blocked"], ["SUSPENDED", "Suspended"]];
  return (
    <>
      <PageHeader title="Businesses" crumbs={["Platform", "Businesses"]}>
        <Link href="/platform/businesses/new" className="pill-primary"><Plus size={16} /> New business</Link>
      </PageHeader>
      <div className="flex flex-wrap gap-1.5 mb-4">
        {tabs.map(([k, l]) => <Link key={l} href={k ? `/platform/businesses?s=${k}` : "/platform/businesses"} className={`rounded-full h-9 px-4 inline-flex items-center text-sm ${s === k ? "bg-ink text-white" : "bg-white"}`}>{l}</Link>)}
      </div>
      <Card>
        <div className="overflow-x-auto -mx-5 -my-2"><table className="tbl">
          <thead><tr><th>Business</th><th>Plan</th><th>Licence</th><th>Status</th><th className="text-right">Users</th><th className="text-right">Orders 30d</th><th className="text-right">Billed</th><th className="text-right">Received</th><th>Last login</th><th></th></tr></thead>
          <tbody>{rows.map(({ c, users, own, orders30, billed, received, lastLogin, access }) => (
            <tr key={c.id}>
              <td><Link href={`/platform/businesses/${c.id}`} className="font-medium hover:text-brand">{c.name}</Link><div className="text-[11px] text-ink-mute">{own ? "Your own company" : `Since ${fmtDate(c.createdAt)}`}</div></td>
              <td><Badge tone="violet">{PLANS[c.plan as PlanId].name}</Badge></td>
              <td className="text-sm whitespace-nowrap">{PERIODS[(c.billingPeriod as Period) ?? "LIFETIME"]?.replace(" (free forever)", "")}<div className="text-[11px] text-ink-mute">{c.validUntil ? `till ${fmtDate(c.validUntil)}` : "never expires"}</div></td>
              <td><AccessBadge s={access.status} /></td>
              <td className="text-right">{users}</td><td className="text-right">{orders30}</td>
              <td className="text-right">{inr(billed)}</td><td className="text-right font-semibold">{inr(received)}</td>
              <td>{lastLogin ? fmtDate(lastLogin) : "—"}</td>
              <td className="text-right">{!own && <form action={openAsAdmin.bind(null, c.id)}><button className="pill-ghost h-8 text-xs">Open CRM</button></form>}</td>
            </tr>))}
            {rows.length === 0 && <tr><td colSpan={10} className="text-center text-ink-mute py-8">No businesses here.</td></tr>}
          </tbody>
        </table></div>
      </Card>
    </>
  );
}
