import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { Printer, Trash2 } from "lucide-react";
import { db, t } from "@/db";
import { requireSuperAdmin } from "@/lib/auth";
import { inr, todayIST } from "@/lib/format";
import { Card, PageHeader, StatusBadge } from "@/components/ui";
import { InvoiceEditor } from "../InvoiceEditor";
import { setInvoiceStatus, deleteInvoice } from "../../actions";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  await requireSuperAdmin();
  const { id } = await params;
  const inv = await db.query.platformInvoices.findFirst({ where: eq(t.platformInvoices.id, id), with: { company: true } });
  if (!inv) notFound();
  const companies = (await db.query.companies.findMany({ columns: { id: true, name: true, address: true, state: true, gstin: true, phone: true, email: true }, with: { users: { columns: { name: true, role: true } } }, orderBy: [asc(t.companies.name)] }))
    .map(({ users, ...c }) => ({ ...c, contact: users.find((u) => u.role === "ADMIN")?.name ?? null }));
  return (
    <>
      <PageHeader title={`Invoice ${inv.number}`} crumbs={["Platform", "Invoices", inv.company.name]}>
        <StatusBadge s={inv.status} />
        <Link href={`/platform/invoices/${id}/print`} target="_blank" className="pill-dark"><Printer size={15} /> {inv.status === "PAID" || inv.status === "PARTIAL" ? "Print receipt" : "Print invoice"}</Link>
        <form action={deleteInvoice.bind(null, id)}><button className="icon-btn" title="Delete"><Trash2 size={15} /></button></form>
      </PageHeader>
      <InvoiceEditor id={id} companies={companies} initial={{ companyId: inv.companyId, items: inv.items, discount: inv.discount, taxPct: inv.taxPct, notes: inv.notes ?? "", issueDate: inv.issueDate.toISOString().slice(0, 10), free: inv.status === "FREE", billTo: inv.billTo, period: inv.period ?? "", dueDate: inv.dueDate ? inv.dueDate.toISOString().slice(0, 10) : "" }} />
      <Card title="Payment" className="mt-4 max-w-4xl">
        <form key={`${inv.status}-${inv.amountPaid}`} action={setInvoiceStatus.bind(null, id)} className="grid md:grid-cols-6 gap-2 items-end">
          <label><span className="label">Status</span><select name="status" defaultValue={inv.status === "PARTIAL" ? "PAID" : inv.status} className="input"><option value="UNPAID">Unpaid</option><option value="PAID">Paid / part paid</option><option value="FREE">Free</option><option value="CANCELLED">Cancelled</option></select></label>
          <label><span className="label">Amount received ₹</span><input name="amountPaid" type="number" min={0} step="0.01" defaultValue={inv.amountPaid || inv.total} className="input" /></label>
          <label><span className="label">Paid on</span><input name="paidAt" type="date" defaultValue={inv.paidAt ? inv.paidAt.toISOString().slice(0, 10) : todayIST()} className="input" /></label>
          <label><span className="label">Method</span><select name="method" defaultValue={inv.paymentMethod ?? "UPI"} className="input">{["UPI", "Bank transfer", "Cash", "Cheque", "Card"].map((m) => <option key={m}>{m}</option>)}</select></label>
          <label><span className="label">Reference / UTR</span><input name="reference" defaultValue={inv.reference ?? ""} className="input" /></label>
          <button className="pill-primary justify-center">Update</button>
        </form>
        <p className="text-xs text-ink-mute mt-2">Total: {inv.status === "FREE" ? "Free" : inr(inv.total)}{inv.status === "PARTIAL" && <> · Received {inr(inv.amountPaid)} · <b className="text-[#C42B2B]">Balance {inr(inv.total - inv.amountPaid)}</b></>}. Enter less than the total for a part payment. When paid, the printout becomes a payment receipt.</p>
      </Card>
    </>
  );
}
