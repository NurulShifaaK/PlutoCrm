import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { Plus, LogIn } from "lucide-react";
import { db, t } from "@/db";
import { requireSuperAdmin } from "@/lib/auth";
import { inr, fmtDate } from "@/lib/format";
import { Card, PageHeader, StatusBadge, Badge, Field } from "@/components/ui";
import { updateBusiness, openAsAdmin, renewBusiness } from "../../actions";
import { PeriodFields } from "../../PeriodFields";
import { accessFor, PERIODS } from "@/lib/subscription";
import { AccessBadge } from "@/components/AccessBadge";
import { ResetLogin } from "../../ResetLogin";

export default async function BusinessPage({ params }: { params: Promise<{ id: string }> }) {
  await requireSuperAdmin();
  const { id } = await params;
  const c = await db.query.companies.findFirst({ where: eq(t.companies.id, id) });
  if (!c) notFound();
  const users = await db.query.users.findMany({ where: eq(t.users.companyId, id), orderBy: [t.users.role, t.users.name] });
  const invoices = await db.query.platformInvoices.findMany({ where: eq(t.platformInvoices.companyId, id), orderBy: [desc(t.platformInvoices.issueDate)] });
  const own = users.some((u) => u.isSuperAdmin);
  const access = accessFor(c);
  const ymd = (d: Date | null) => (d ? new Date(d.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10) : undefined);
  return (
    <>
      <PageHeader title={c.name} crumbs={["Platform", "Businesses", c.name]}>
        <AccessBadge s={access.status} />
        <Link href={`/platform/invoices/new?companyId=${id}`} className="pill-ghost"><Plus size={15} /> New invoice</Link>
        <form action={openAsAdmin.bind(null, id)}><button className="pill-primary"><LogIn size={15} /> Open their CRM</button></form>
      </PageHeader>
      <div className="grid xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2" title="Business">
          <form action={updateBusiness.bind(null, id)} className="grid md:grid-cols-2 gap-3">
            <Field label="Name"><input name="name" defaultValue={c.name} className="input" /></Field>
            <Field label="Plan"><select name="plan" defaultValue={c.plan} className="input"><option value="BASIC">Basic</option><option value="PRO">Pro</option><option value="PROMAX">Pro Max</option><option value="CUSTOM">Custom</option></select></Field>
            <Field label="GSTIN"><input name="gstin" defaultValue={c.gstin ?? ""} className="input" /></Field>
            <Field label="Phone"><input name="phone" defaultValue={c.phone ?? ""} className="input" /></Field>
            <Field label="Email"><input name="email" defaultValue={c.email ?? ""} className="input" /></Field>
            <Field label="State"><input name="state" defaultValue={c.state ?? ""} className="input" /></Field>
            <Field label="Address" className="md:col-span-2"><input name="address" defaultValue={c.address ?? ""} className="input" /></Field>
            <Field label="WhatsApp messages / month"><input name="whatsappAllowance" type="number" defaultValue={c.whatsappAllowance} className="input" /></Field>
            <Field label="AI call minutes / month"><input name="aiMinutesAllowance" type="number" defaultValue={c.aiMinutesAllowance} className="input" /></Field>
            <Field label="Internal notes" className="md:col-span-2"><textarea name="notes" rows={2} defaultValue={c.notes ?? ""} className="textarea" /></Field>
            <div className="md:col-span-2 pt-3 border-t border-line">
              <div className="font-medium mb-2">Licence</div>
              {own ? <div className="text-sm text-ink-soft">This is your own company – it never expires.</div>
                : <PeriodFields defaultPeriod={c.billingPeriod} defaultFrom={ymd(c.validFrom ?? c.createdAt)} defaultUntil={c.billingPeriod === "CUSTOM" ? ymd(c.validUntil) : undefined} />}
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={c.active} className="h-4 w-4 accent-[#1E6BFF]" /> Active (untick to suspend – blocks all their logins now)</label>
            <div className="md:col-span-2"><button className="pill-primary">Save</button></div>
          </form>
        </Card>
        <div className="space-y-4">
          {!own && (
            <div id="renew" className="card">
              <div className="flex items-center justify-between mb-3"><h3 className="text-[17px] font-medium">Renew licence</h3><AccessBadge s={access.status} /></div>
              <div className="text-sm text-ink-soft mb-3">{c.validUntil ? <>Current: {PERIODS[c.billingPeriod as keyof typeof PERIODS] ?? c.billingPeriod}, valid till <b className="text-ink">{fmtDate(c.validUntil)}</b>.</> : <>Lifetime – never expires.</>} The new period starts the day after the current one ends (or today if already expired).</div>
              <form action={renewBusiness.bind(null, id)} className="space-y-3">
                <select name="period" defaultValue={c.billingPeriod === "MONTHLY" ? "MONTHLY" : "YEARLY"} className="input"><option value="MONTHLY">Renew for 1 month</option><option value="YEARLY">Renew for 1 year</option><option value="LIFETIME">Make lifetime (free forever)</option></select>
                <div className="grid grid-cols-[1fr_90px] gap-2">
                  <input name="amount" type="number" min={0} step="1" placeholder="Quote ₹ (before GST)" className="input" />
                  <select name="taxPct" defaultValue="18" className="input"><option value="18">18%</option><option value="0">0%</option></select>
                </div>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="free" className="h-4 w-4 accent-[#1E6BFF]" /> Free renewal (receipt shows ₹0)</label>
                <button className="pill-dark w-full justify-center">Renew now</button>
                <p className="text-[11px] text-ink-mute">Enter a price (or tick free) to create a receipt automatically. Leave empty to only extend the date.</p>
              </form>
            </div>
          )}
          {(() => { const a = users.find((u) => u.role === "ADMIN"); return a ? (
            <Card title="Login details to share">
              <ResetLogin userId={a.id} businessName={c.name} adminName={a.name} email={a.email} phone={c.phone} />
            </Card>
          ) : null; })()}
          <Card title="Invoices & receipts">
            {invoices.map((i) => (
              <Link key={i.id} href={`/platform/invoices/${i.id}`} className="flex items-center justify-between py-2 border-b border-[#F0F1F3] last:border-0 hover:text-brand">
                <span className="text-sm"><b>{i.number}</b><span className="text-ink-mute text-xs"> · {fmtDate(i.issueDate)}</span></span>
                <span className="flex items-center gap-2 text-sm">{inr(i.total)} <StatusBadge s={i.status} /></span>
              </Link>
            ))}
            {!invoices.length && <div className="text-sm text-ink-mute">No invoices yet.</div>}
          </Card>
          <Card title="Users">
            <div className="space-y-3">{users.map((u) => (
              <div key={u.id}>
                <div className="flex items-center justify-between text-sm"><span><b>{u.name}</b> <span className="text-ink-mute text-xs">{u.email}</span></span><StatusBadge s={u.role} /></div>
                
              </div>
            ))}</div>
          </Card>
        </div>
      </div>
    </>
  );
}
