import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, t } from "@/db";
import { requireSuperAdmin } from "@/lib/auth";
import { inr, fmtDate } from "@/lib/format";
import { Logo } from "@/components/Logo";
import { PrintButton } from "@/components/PrintButton";

export default async function PrintInvoice({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireSuperAdmin();
  const { id } = await params;
  const inv = await db.query.platformInvoices.findFirst({ where: eq(t.platformInvoices.id, id), with: { company: true } });
  if (!inv) notFound();
  const seller = await db.query.companies.findFirst({ where: eq(t.companies.id, user.companyId) });
  const sub = inv.items.reduce((s, i) => s + i.qty * i.price, 0);
  const taxable = Math.max(0, sub - inv.discount);
  const tax = inv.status === "FREE" ? 0 : (taxable * inv.taxPct) / 100;
  const receipt = inv.status === "PAID";
  return (
    <div className="bg-white min-h-screen p-8 print:p-0">
      <div className="max-w-3xl mx-auto">
        <div className="flex justify-end mb-4 print:hidden"><PrintButton /></div>
        <div className="flex justify-between gap-6 pb-6 border-b border-line">
          <div>
            <div className="flex items-center gap-2"><Logo /><span className="text-xl font-semibold">{seller?.name ?? "Pluto CRM"}</span></div>
            <div className="text-xs text-ink-soft mt-2 max-w-xs">{seller?.address}</div>
            {seller?.gstin && <div className="text-xs text-ink-soft">GSTIN: {seller.gstin}</div>}
            {seller?.phone && <div className="text-xs text-ink-soft">{seller.phone} {seller.email && `· ${seller.email}`}</div>}
          </div>
          <div className="text-right">
            <div className="text-2xl font-semibold tracking-tight">{receipt ? "PAYMENT RECEIPT" : inv.status === "FREE" ? "COMPLIMENTARY LICENCE" : "TAX INVOICE"}</div>
            <div className="text-sm mt-1">{inv.number}</div>
            <div className="text-xs text-ink-soft">Date: {fmtDate(inv.issueDate)}</div>
          </div>
        </div>
        <div className="py-5 text-sm">
          <div className="text-xs text-ink-soft">Billed to</div>
          <div className="font-medium">{inv.company.name}</div>
          <div className="text-xs text-ink-soft">{inv.company.address}</div>
          {inv.company.gstin && <div className="text-xs text-ink-soft">GSTIN: {inv.company.gstin}</div>}
        </div>
        <table className="tbl">
          <thead><tr><th>#</th><th>Description</th><th className="text-right">Qty</th><th className="text-right">Rate</th><th className="text-right">Amount</th></tr></thead>
          <tbody>{inv.items.map((i, k) => <tr key={k}><td>{k + 1}</td><td>{i.description}</td><td className="text-right">{i.qty}</td><td className="text-right">{inr(i.price)}</td><td className="text-right">{inr(i.qty * i.price)}</td></tr>)}</tbody>
        </table>
        <div className="ml-auto max-w-xs space-y-1.5 mt-5 text-sm">
          <div className="flex justify-between"><span className="text-ink-soft">Subtotal</span><span>{inr(sub)}</span></div>
          {inv.discount > 0 && <div className="flex justify-between"><span className="text-ink-soft">Discount</span><span>− {inr(inv.discount)}</span></div>}
          {inv.status !== "FREE" && inv.taxPct > 0 && <>
            <div className="flex justify-between"><span className="text-ink-soft">CGST {inv.taxPct / 2}%</span><span>{inr(tax / 2)}</span></div>
            <div className="flex justify-between"><span className="text-ink-soft">SGST {inv.taxPct / 2}%</span><span>{inr(tax / 2)}</span></div>
          </>}
          <div className="flex justify-between text-lg font-semibold pt-2 border-t border-line"><span>Total</span><span>{inv.status === "FREE" ? "₹0 (Free)" : inr(inv.total)}</span></div>
        </div>
        {receipt && (
          <div className="mt-6 rounded-2xl bg-[#E4F7EC] p-4 text-sm text-[#178A4C]">
            <b>Received with thanks</b> {inr(inv.total)} on {fmtDate(inv.paidAt)} by {inv.paymentMethod}{inv.reference && ` (ref ${inv.reference})`}.
          </div>
        )}
        {inv.notes && <div className="mt-6 text-sm"><div className="text-xs text-ink-soft">Notes</div><div className="whitespace-pre-line">{inv.notes}</div></div>}
        <div className="mt-10 text-xs text-ink-mute">One-time licence for Pluto CRM. This is a computer-generated document.</div>
      </div>
    </div>
  );
}
