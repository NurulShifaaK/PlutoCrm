import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, t } from "@/db";
import { requireSuperAdmin } from "@/lib/auth";
import { inr, fmtDate } from "@/lib/format";
import { amountInWords } from "@/lib/words";
import { Logo } from "@/components/Logo";
import { PrintButton } from "@/components/PrintButton";

const same = (a?: string | null, b?: string | null) => !a || !b || a.trim().toLowerCase() === b.trim().toLowerCase();

export default async function PrintInvoice({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireSuperAdmin();
  const { id } = await params;
  const inv = await db.query.platformInvoices.findFirst({ where: eq(t.platformInvoices.id, id), with: { company: true } });
  if (!inv) notFound();
  const settings = await db.query.platformSettings.findFirst({ where: eq(t.platformSettings.id, "default") });
  const own = await db.query.companies.findFirst({ where: eq(t.companies.id, user.companyId) });
  // Your details: from Platform → Settings, falling back to your own company in the CRM.
  const s = { name: own?.name, address: own?.address ?? undefined, state: own?.state ?? undefined, gstin: own?.gstin ?? undefined, phone: own?.phone ?? undefined, email: own?.email ?? undefined, ...(settings?.seller ?? {}) };
  const b = inv.billTo ?? { name: inv.company.name, address: inv.company.address ?? undefined, state: inv.company.state ?? undefined, gstin: inv.company.gstin ?? undefined, phone: inv.company.phone ?? undefined, email: inv.company.email ?? undefined };

  const free = inv.status === "FREE";
  const sub = inv.items.reduce((x, i) => x + i.qty * i.price, 0);
  const taxable = Math.max(0, sub - inv.discount);
  const tax = free ? 0 : (taxable * inv.taxPct) / 100;
  const intra = same(s.state, b.state); // same state → CGST + SGST, else IGST
  const paid = inv.status === "PAID" ? inv.amountPaid || inv.total : inv.status === "PARTIAL" ? inv.amountPaid : 0;
  const receipt = inv.status === "PAID" || inv.status === "PARTIAL";
  const title = receipt ? "PAYMENT RECEIPT" : free ? "COMPLIMENTARY LICENCE" : "TAX INVOICE";

  return (
    <div className="bg-white min-h-screen p-8 print:p-0 text-[13px]">
      <div className="max-w-3xl mx-auto">
        <div className="flex justify-end mb-4 print:hidden"><PrintButton /></div>
        <div className="flex justify-between gap-6 pb-5 border-b-2 border-ink">
          <div>
            <div className="flex items-center gap-2"><Logo /><span className="text-xl font-semibold">{s.name ?? "Pluto CRM"}</span></div>
            {s.address && <div className="text-ink-soft mt-2 max-w-xs whitespace-pre-line">{s.address}{s.state && `, ${s.state}`}</div>}
            {s.gstin && <div className="text-ink-soft">GSTIN: <b className="text-ink">{s.gstin}</b>{s.pan && <> · PAN: {s.pan}</>}</div>}
            {(s.phone || s.email) && <div className="text-ink-soft">{[s.phone, s.email].filter(Boolean).join(" · ")}</div>}
          </div>
          <div className="text-right">
            <div className="text-2xl font-semibold tracking-tight">{title}</div>
            <div className="mt-1 font-medium">{inv.number}</div>
            <div className="text-ink-soft">Date: {fmtDate(inv.issueDate)}</div>
            {inv.dueDate && !receipt && !free && <div className="text-ink-soft">Due: {fmtDate(inv.dueDate)}</div>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 py-5">
          <div>
            <div className="text-[11px] uppercase tracking-wide text-ink-mute">Bill to</div>
            <div className="font-semibold text-[14px] mt-1">{b.name}</div>
            {"contact" in b && b.contact && <div>Attn: {b.contact}</div>}
            {b.address && <div className="text-ink-soft whitespace-pre-line">{b.address}</div>}
            {b.state && <div className="text-ink-soft">State: {b.state}</div>}
            {b.gstin && <div className="text-ink-soft">GSTIN: <b className="text-ink">{b.gstin}</b></div>}
            {(b.phone || b.email) && <div className="text-ink-soft">{[b.phone, b.email].filter(Boolean).join(" · ")}</div>}
          </div>
          {inv.period && (
            <div className="text-right">
              <div className="text-[11px] uppercase tracking-wide text-ink-mute">Licence</div>
              <div className="font-medium mt-1">{inv.period}</div>
              {s.sac && <div className="text-ink-soft">SAC: {s.sac}</div>}
            </div>
          )}
        </div>

        <table className="w-full border-collapse">
          <thead><tr className="bg-[#F1F2F4] text-left"><th className="p-2.5 w-10">#</th><th className="p-2.5">Description</th><th className="p-2.5 text-right w-16">Qty</th><th className="p-2.5 text-right w-32">Rate</th><th className="p-2.5 text-right w-32">Amount</th></tr></thead>
          <tbody>{inv.items.map((i, k) => <tr key={k} className="border-b border-line"><td className="p-2.5">{k + 1}</td><td className="p-2.5">{i.description}</td><td className="p-2.5 text-right">{i.qty}</td><td className="p-2.5 text-right">{inr(i.price)}</td><td className="p-2.5 text-right">{inr(i.qty * i.price)}</td></tr>)}</tbody>
        </table>

        <div className="grid grid-cols-[1fr_280px] gap-6 mt-5">
          <div>
            {!free && <div><div className="text-[11px] uppercase tracking-wide text-ink-mute">Amount in words</div><div className="font-medium mt-1">{amountInWords(inv.total)}</div></div>}
            {(s.bankName || s.accountNo || s.upi) && !receipt && !free && (
              <div className="mt-4">
                <div className="text-[11px] uppercase tracking-wide text-ink-mute">Payment details</div>
                {s.accountName && <div>A/c name: {s.accountName}</div>}
                {s.bankName && <div>Bank: {s.bankName}</div>}
                {s.accountNo && <div>A/c no: {s.accountNo}{s.ifsc && ` · IFSC: ${s.ifsc}`}</div>}
                {s.upi && <div>UPI: <b>{s.upi}</b></div>}
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between"><span className="text-ink-soft">Subtotal</span><span>{inr(sub)}</span></div>
            {inv.discount > 0 && <div className="flex justify-between"><span className="text-ink-soft">Discount</span><span>− {inr(inv.discount)}</span></div>}
            {!free && inv.taxPct > 0 && (intra ? <>
              <div className="flex justify-between"><span className="text-ink-soft">CGST {inv.taxPct / 2}%</span><span>{inr(tax / 2)}</span></div>
              <div className="flex justify-between"><span className="text-ink-soft">SGST {inv.taxPct / 2}%</span><span>{inr(tax / 2)}</span></div>
            </> : <div className="flex justify-between"><span className="text-ink-soft">IGST {inv.taxPct}%</span><span>{inr(tax)}</span></div>)}
            <div className="flex justify-between text-[16px] font-semibold pt-2 border-t border-ink"><span>Total</span><span>{free ? "₹0 (Free)" : inr(inv.total)}</span></div>
            {receipt && <>
              <div className="flex justify-between text-[#178A4C]"><span>Received</span><span>{inr(paid)}</span></div>
              <div className="flex justify-between font-semibold"><span>Balance due</span><span>{inr(Math.max(0, inv.total - paid))}</span></div>
            </>}
          </div>
        </div>

        {receipt && (
          <div className="mt-6 rounded-2xl bg-[#E4F7EC] p-4 text-[#178A4C]">
            <b>Received with thanks</b> {inr(paid)} ({amountInWords(paid)}) on {fmtDate(inv.paidAt)} by {inv.paymentMethod}{inv.reference && ` · ref ${inv.reference}`}.
          </div>
        )}
        {inv.notes && <div className="mt-6"><div className="text-[11px] uppercase tracking-wide text-ink-mute">Notes</div><div className="whitespace-pre-line mt-1">{inv.notes}</div></div>}
        {s.terms && <div className="mt-4"><div className="text-[11px] uppercase tracking-wide text-ink-mute">Terms</div><div className="whitespace-pre-line mt-1 text-ink-soft">{s.terms}</div></div>}

        <div className="flex justify-between items-end mt-12">
          <div className="text-xs text-ink-mute">This is a computer-generated document.</div>
          <div className="text-center"><div className="h-12" /><div className="border-t border-ink pt-1 px-6">{s.signatory ? `${s.signatory} · ` : ""}For {s.name ?? "Pluto CRM"}</div></div>
        </div>
      </div>
    </div>
  );
}
