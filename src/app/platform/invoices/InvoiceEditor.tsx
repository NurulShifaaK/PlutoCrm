"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { saveInvoice } from "../actions";

type Item = { description: string; qty: number; price: number };
type BillTo = { name?: string; contact?: string; address?: string; state?: string; gstin?: string; phone?: string; email?: string };
type Co = { id: string; name: string; address?: string | null; state?: string | null; gstin?: string | null; phone?: string | null; email?: string | null; contact?: string | null };
const fromCo = (c?: Co): BillTo => (c ? { name: c.name, contact: c.contact ?? "", address: c.address ?? "", state: c.state ?? "", gstin: c.gstin ?? "", phone: c.phone ?? "", email: c.email ?? "" } : {});
const inr = (n: number) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

export function InvoiceEditor({ id, companies, initial }: { id: string | null; companies: Co[]; initial: { companyId: string; items: Item[]; discount: number; taxPct: number; notes: string; issueDate: string; free: boolean; billTo?: BillTo | null; period?: string; dueDate?: string } }) {
  const r = useRouter();
  const [v, setV] = useState({ ...initial, billTo: initial.billTo ?? fromCo(companies.find((c) => c.id === initial.companyId)), period: initial.period ?? "", dueDate: initial.dueDate ?? "" });
  const setB = (p: Partial<BillTo>) => setV({ ...v, billTo: { ...v.billTo, ...p } });
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const sub = v.items.reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.price) || 0), 0);
  const taxable = Math.max(0, sub - (v.discount || 0));
  const tax = (taxable * (v.taxPct || 0)) / 100;
  const total = v.free ? 0 : taxable + tax;
  const setItem = (k: number, p: Partial<Item>) => setV({ ...v, items: v.items.map((i, x) => (x === k ? { ...i, ...p } : i)) });
  const save = () => start(async () => { const res = await saveInvoice(id, v); if (res.ok) r.push(`/platform/invoices/${res.id}`); else setErr(res.error); r.refresh(); });
  return (
    <div className="grid xl:grid-cols-3 gap-4">
      <div className="card xl:col-span-2">
        <div className="grid md:grid-cols-2 gap-3 mb-4">
          <label><span className="label">Business</span><select value={v.companyId} onChange={(e) => setV({ ...v, companyId: e.target.value, billTo: fromCo(companies.find((c) => c.id === e.target.value)) })} className="input">{companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <div className="grid grid-cols-2 gap-3">
            <label><span className="label">Invoice date</span><input type="date" value={v.issueDate} onChange={(e) => setV({ ...v, issueDate: e.target.value })} className="input" /></label>
            <label><span className="label">Due date</span><input type="date" value={v.dueDate} onChange={(e) => setV({ ...v, dueDate: e.target.value })} className="input" /></label>
          </div>
        </div>
        <div className="rounded-2xl bg-[#F4F5F7] p-4 mb-4">
          <div className="flex items-center justify-between mb-2"><span className="font-medium text-sm">Bill to (customer details on the receipt)</span><button type="button" onClick={() => setV({ ...v, billTo: fromCo(companies.find((c) => c.id === v.companyId)) })} className="pill-ghost h-8 text-xs bg-white">Fill from business</button></div>
          <div className="grid md:grid-cols-2 gap-2">
            <input value={v.billTo.name ?? ""} onChange={(e) => setB({ name: e.target.value })} placeholder="Customer / business name" className="input h-10 bg-white" />
            <input value={v.billTo.contact ?? ""} onChange={(e) => setB({ contact: e.target.value })} placeholder="Contact person" className="input h-10 bg-white" />
            <input value={v.billTo.address ?? ""} onChange={(e) => setB({ address: e.target.value })} placeholder="Address" className="input h-10 bg-white md:col-span-2" />
            <input value={v.billTo.state ?? ""} onChange={(e) => setB({ state: e.target.value })} placeholder="State (for CGST/SGST or IGST)" className="input h-10 bg-white" />
            <input value={v.billTo.gstin ?? ""} onChange={(e) => setB({ gstin: e.target.value.toUpperCase() })} placeholder="GSTIN" className="input h-10 bg-white" />
            <input value={v.billTo.phone ?? ""} onChange={(e) => setB({ phone: e.target.value })} placeholder="Phone" className="input h-10 bg-white" />
            <input value={v.billTo.email ?? ""} onChange={(e) => setB({ email: e.target.value })} placeholder="Email" className="input h-10 bg-white" />
          </div>
          <input value={v.period} onChange={(e) => setV({ ...v, period: e.target.value })} placeholder="Licence period, e.g. Pro · Yearly · 1 Jan 2027 – 31 Dec 2027" className="input h-10 bg-white mt-2" />
        </div>
        <table className="tbl">
          <thead><tr><th>Description</th><th className="w-28">Qty</th><th className="w-40">Price ₹</th><th className="w-28 text-right">Amount</th><th className="w-10"></th></tr></thead>
          <tbody>{v.items.map((i, k) => (
            <tr key={k}>
              <td><input value={i.description} onChange={(e) => setItem(k, { description: e.target.value })} className="input h-10" /></td>
              <td><input type="number" min={1} value={i.qty} onChange={(e) => setItem(k, { qty: Number(e.target.value) })} className="input h-10 px-3 text-center" /></td>
              <td><input type="number" min={0} step="0.01" value={i.price} onChange={(e) => setItem(k, { price: Number(e.target.value) })} className="input h-10" /></td>
              <td className="text-right">{inr((Number(i.qty) || 0) * (Number(i.price) || 0))}</td>
              <td><button onClick={() => setV({ ...v, items: v.items.filter((_, x) => x !== k) })} className="icon-btn h-8 w-8"><Trash2 size={14} /></button></td>
            </tr>))}</tbody>
        </table>
        <button onClick={() => setV({ ...v, items: [...v.items, { description: "", qty: 1, price: 0 }] })} className="pill-ghost h-9 mt-3"><Plus size={15} /> Add line</button>
        <div className="mt-3 flex flex-wrap gap-2">
          {["Extra user licences", "Onboarding & training", "Data migration (Zoho / Tally / Excel)", "WhatsApp Business API setup", "Annual support & updates"].map((d) => (
            <button key={d} onClick={() => setV({ ...v, items: [...v.items, { description: d, qty: 1, price: 0 }] })} className="pill-soft h-8 text-xs">+ {d}</button>
          ))}
        </div>
        <label className="block mt-4"><span className="label">Notes on the invoice</span><textarea value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} rows={2} className="textarea" placeholder="Bank / UPI details, terms…" /></label>
      </div>
      <div className="card h-fit space-y-3">
        <div className="flex justify-between text-sm"><span className="text-ink-soft">Subtotal</span><span>{inr(sub)}</span></div>
        <label className="flex justify-between items-center text-sm gap-3"><span className="text-ink-soft">Discount ₹</span><input type="number" min={0} value={v.discount} onChange={(e) => setV({ ...v, discount: Number(e.target.value) })} className="input h-9 w-32 text-right" /></label>
        <label className="flex justify-between items-center text-sm gap-3"><span className="text-ink-soft">GST %</span><input type="number" min={0} value={v.taxPct} onChange={(e) => setV({ ...v, taxPct: Number(e.target.value) })} className="input h-9 w-32 text-right" /></label>
        <div className="flex justify-between text-sm"><span className="text-ink-soft">GST</span><span>{inr(v.free ? 0 : tax)}</span></div>
        <div className="flex justify-between text-xl font-semibold pt-3 border-t border-line"><span>Total</span><span>{v.free ? "FREE" : inr(total)}</span></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.free} onChange={(e) => setV({ ...v, free: e.target.checked })} className="h-4 w-4 accent-[#1E6BFF]" /> Complimentary (free)</label>
        {err && <div className="text-sm text-[#C42B2B]">{err}</div>}
        <button onClick={save} disabled={pending} className="pill-primary w-full justify-center">{pending ? "Saving…" : "Save invoice"}</button>
      </div>
    </div>
  );
}
