"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { saveInvoice } from "../actions";

type Item = { description: string; qty: number; price: number };
const inr = (n: number) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

export function InvoiceEditor({ id, companies, initial }: { id: string | null; companies: { id: string; name: string }[]; initial: { companyId: string; items: Item[]; discount: number; taxPct: number; notes: string; issueDate: string; free: boolean } }) {
  const r = useRouter();
  const [v, setV] = useState(initial);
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
          <label><span className="label">Business</span><select value={v.companyId} onChange={(e) => setV({ ...v, companyId: e.target.value })} className="input">{companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label><span className="label">Invoice date</span><input type="date" value={v.issueDate} onChange={(e) => setV({ ...v, issueDate: e.target.value })} className="input" /></label>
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
