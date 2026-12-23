import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { Plus, LogIn } from "lucide-react";
import { db, t } from "@/db";
import { requireSuperAdmin } from "@/lib/auth";
import { inr, fmtDate } from "@/lib/format";
import { Card, PageHeader, StatusBadge, Badge, Field } from "@/components/ui";
import { updateBusiness, openAsAdmin } from "../../actions";
import { ResetLogin } from "../../ResetLogin";

export default async function BusinessPage({ params }: { params: Promise<{ id: string }> }) {
  await requireSuperAdmin();
  const { id } = await params;
  const c = await db.query.companies.findFirst({ where: eq(t.companies.id, id) });
  if (!c) notFound();
  const users = await db.query.users.findMany({ where: eq(t.users.companyId, id), orderBy: [t.users.role, t.users.name] });
  const invoices = await db.query.platformInvoices.findMany({ where: eq(t.platformInvoices.companyId, id), orderBy: [desc(t.platformInvoices.issueDate)] });
  return (
    <>
      <PageHeader title={c.name} crumbs={["Platform", "Businesses", c.name]}>
        {!c.active && <Badge tone="red">Inactive</Badge>}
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
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={c.active} className="h-4 w-4 accent-[#1E6BFF]" /> Active (untick to block all their logins)</label>
            <div className="md:col-span-2"><button className="pill-primary">Save</button></div>
          </form>
        </Card>
        <div className="space-y-4">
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
