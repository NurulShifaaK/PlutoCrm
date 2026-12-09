import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { MessageCircle } from "lucide-react";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { inr, fmtDate } from "@/lib/format";
import { Card, PageHeader, StatusBadge } from "@/components/ui";
import { PrintButton } from "@/components/PrintButton";
import { addPayment, sendReminder } from "../actions";

function words(n: number): string {
  const a = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const b = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const two = (x: number) => (x < 20 ? a[x] : b[Math.floor(x / 10)] + (x % 10 ? " " + a[x % 10] : ""));
  const three = (x: number) => (x >= 100 ? a[Math.floor(x / 100)] + " Hundred" + (x % 100 ? " " + two(x % 100) : "") : two(x));
  n = Math.round(n);
  if (n === 0) return "Zero";
  const parts: string[] = [];
  const cr = Math.floor(n / 1e7), la = Math.floor((n % 1e7) / 1e5), th = Math.floor((n % 1e5) / 1e3), rest = n % 1e3;
  if (cr) parts.push(three(cr) + " Crore"); if (la) parts.push(two(la) + " Lakh"); if (th) parts.push(two(th) + " Thousand"); if (rest) parts.push(three(rest));
  return parts.join(" ");
}

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { company } = await requireUser();
  const inv = await db.query.invoices.findFirst({ where: and(eq(t.invoices.id, id), eq(t.invoices.companyId, company.id)), with: { customer: true, payments: true, order: { with: { items: { with: { product: true } } } } } });
  if (!inv) notFound();
  const bal = inv.total - inv.paid;
  return (
    <>
      <div className="print:hidden"><PageHeader title={`Invoice ${inv.number}`} crumbs={["Sales", "Invoices", inv.number]}>
        <StatusBadge s={inv.status} />
        {bal > 0 && <form action={sendReminder.bind(null, id)}><button className="pill-ghost"><MessageCircle size={15} /> WhatsApp reminder</button></form>}
        <PrintButton />
      </PageHeader></div>
      <div className="grid xl:grid-cols-3 gap-4">
        <div className="card xl:col-span-2 print:shadow-none print:col-span-3" id="invoice">
          <div className="flex justify-between gap-6 pb-5 border-b border-line">
            <div><div className="text-xl font-semibold">{company.name}</div><div className="text-xs text-ink-soft mt-1 max-w-xs">{company.address}</div><div className="text-xs text-ink-soft">GSTIN: {company.gstin ?? "—"}</div></div>
            <div className="text-right"><div className="text-2xl font-semibold tracking-tight">TAX INVOICE</div><div className="text-sm mt-1">{inv.number}</div><div className="text-xs text-ink-soft">Date: {fmtDate(inv.issueDate)} · Due: {fmtDate(inv.dueDate)}</div></div>
          </div>
          <div className="py-4 text-sm"><div className="text-xs text-ink-soft">Bill to</div><div className="font-medium">{inv.customer.name}</div><div className="text-xs text-ink-soft">{inv.customer.address}</div>{inv.customer.gstin && <div className="text-xs text-ink-soft">GSTIN: {inv.customer.gstin}</div>}</div>
          <table className="tbl">
            <thead><tr><th>#</th><th>Item</th><th className="text-right">Qty</th><th className="text-right">Rate</th><th className="text-right">GST</th><th className="text-right">Amount</th></tr></thead>
            <tbody>{inv.order?.items.map((i, k) => <tr key={i.id}><td>{k + 1}</td><td>{i.product.name}</td><td className="text-right">{i.qty}</td><td className="text-right">{inr(i.price)}</td><td className="text-right">{i.gstRate}%</td><td className="text-right">{inr(i.lineTotal)}</td></tr>)}</tbody>
          </table>
          <div className="ml-auto max-w-xs space-y-1.5 mt-4 text-sm">
            <div className="flex justify-between"><span className="text-ink-soft">Taxable value</span><span>{inr(inv.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-ink-soft">CGST</span><span>{inr(inv.tax / 2)}</span></div>
            <div className="flex justify-between"><span className="text-ink-soft">SGST</span><span>{inr(inv.tax / 2)}</span></div>
            <div className="flex justify-between text-lg font-semibold pt-2 border-t border-line"><span>Total</span><span>{inr(inv.total)}</span></div>
            <div className="flex justify-between"><span className="text-ink-soft">Paid</span><span>{inr(inv.paid)}</span></div>
            <div className="flex justify-between font-semibold"><span>Balance due</span><span>{inr(bal)}</span></div>
          </div>
          <div className="text-xs text-ink-soft mt-4">Amount in words: Rupees {words(inv.total)} only. Intra-state supply (CGST + SGST). For inter-state, show IGST.</div>
        </div>
        <div className="space-y-4 print:hidden">
          {bal > 0.5 && (
            <Card title="Record payment">
              <form action={addPayment.bind(null, id)} className="space-y-3">
                <input name="amount" type="number" step="0.01" defaultValue={bal.toFixed(2)} className="input" />
                <select name="method" className="input">{["UPI", "Cash", "Bank transfer", "Cheque", "Card"].map((m) => <option key={m}>{m}</option>)}</select>
                <input name="reference" placeholder="Reference / UTR (optional)" className="input" />
                <button className="pill-primary">Save payment</button>
              </form>
            </Card>
          )}
          <Card title="Payments">
            {inv.payments.map((p) => <div key={p.id} className="flex justify-between text-sm py-1.5"><span>{fmtDate(p.paidAt)} · {p.method}</span><b>{inr(p.amount)}</b></div>)}
            {!inv.payments.length && <div className="text-sm text-ink-mute">No payments yet.</div>}
          </Card>
        </div>
      </div>
    </>
  );
}
