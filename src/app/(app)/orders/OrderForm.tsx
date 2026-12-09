"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { submitOrder } from "./actions";

type P = { id: string; name: string; price: number; gstRate: number; stock: number; sku: string };
type C = { id: string; name: string; city: string | null; ownerId: string | null };
const inr = (n: number) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

export function OrderForm({ customers, products, reps, initialCustomer }: { customers: C[]; products: P[]; reps: { id: string; name: string }[]; initialCustomer?: string }) {
  const router = useRouter();
  const [customerId, setCustomer] = useState(initialCustomer ?? "");
  const [repId, setRep] = useState(customers.find((c) => c.id === initialCustomer)?.ownerId ?? "");
  const [lines, setLines] = useState<{ productId: string; qty: number; price: number }[]>([{ productId: "", qty: 1, price: 0 }]);
  const [notes, setNotes] = useState("");
  const [autoInvoice, setAuto] = useState(true);
  const [dueDays, setDue] = useState(15);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const totals = lines.reduce((acc, l) => {
    const p = byId.get(l.productId); if (!p) return acc;
    const base = l.price * l.qty; acc.sub += base; acc.tax += (base * p.gstRate) / 100; return acc;
  }, { sub: 0, tax: 0 });
  const set = (i: number, patch: Partial<(typeof lines)[0]>) => setLines(lines.map((l, k) => (k === i ? { ...l, ...patch } : l)));

  function save() {
    setErr("");
    if (!customerId) return setErr("Choose a customer");
    const items = lines.filter((l) => l.productId && l.qty > 0);
    if (!items.length) return setErr("Add at least one product");
    start(async () => {
      const r = await submitOrder({ customerId, repId: repId || null, items, notes, autoInvoice, dueDays });
      if (r.ok) router.push(`/orders/${r.id}`); else setErr(r.error);
    });
  }

  return (
    <div className="grid xl:grid-cols-3 gap-4">
      <div className="card xl:col-span-2">
        <div className="grid md:grid-cols-2 gap-4 mb-5">
          <label><span className="label">Customer *</span>
            <select value={customerId} onChange={(e) => { setCustomer(e.target.value); const c = customers.find((x) => x.id === e.target.value); if (c?.ownerId) setRep(c.ownerId); }} className="input">
              <option value="">Choose customer…</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.city}</option>)}
            </select></label>
          <label><span className="label">Salesman</span>
            <select value={repId} onChange={(e) => setRep(e.target.value)} className="input"><option value="">Office order</option>{reps.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
        </div>
        <table className="tbl">
          <thead><tr><th>Product</th><th className="w-24">Qty</th><th className="w-32">Price</th><th className="w-28 text-right">Total</th><th className="w-10"></th></tr></thead>
          <tbody>
            {lines.map((l, i) => {
              const p = byId.get(l.productId);
              return (
                <tr key={i}>
                  <td><select value={l.productId} onChange={(e) => { const np = byId.get(e.target.value); set(i, { productId: e.target.value, price: np?.price ?? 0 }); }} className="input h-10">
                    <option value="">Choose product…</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.stock} in stock)</option>)}</select></td>
                  <td><input type="number" min={1} value={l.qty} onChange={(e) => set(i, { qty: Number(e.target.value) })} className="input h-10" /></td>
                  <td><input type="number" step="0.01" value={l.price} onChange={(e) => set(i, { price: Number(e.target.value) })} className="input h-10" /></td>
                  <td className="text-right">{p ? inr(l.price * l.qty * (1 + p.gstRate / 100)) : "—"}<div className="text-[10px] text-ink-mute">{p ? `incl. ${p.gstRate}% GST` : ""}</div></td>
                  <td><button onClick={() => setLines(lines.filter((_, k) => k !== i))} className="icon-btn h-8 w-8"><Trash2 size={14} /></button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <button onClick={() => setLines([...lines, { productId: "", qty: 1, price: 0 }])} className="pill-ghost h-9 mt-3"><Plus size={15} /> Add line</button>
        <label className="block mt-5"><span className="label">Notes</span><textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="textarea" /></label>
      </div>
      <div className="card h-fit space-y-3">
        <div className="flex justify-between text-sm"><span className="text-ink-soft">Subtotal</span><span>{inr(totals.sub)}</span></div>
        <div className="flex justify-between text-sm"><span className="text-ink-soft">GST</span><span>{inr(totals.tax)}</span></div>
        <div className="flex justify-between text-xl font-semibold pt-3 border-t border-line"><span>Total</span><span>{inr(totals.sub + totals.tax)}</span></div>
        <label className="flex items-center gap-2 text-sm pt-2"><input type="checkbox" checked={autoInvoice} onChange={(e) => setAuto(e.target.checked)} className="h-4 w-4 accent-[#1E6BFF]" /> Create GST invoice now</label>
        {autoInvoice && <label className="block"><span className="label">Payment due in (days)</span><input type="number" value={dueDays} onChange={(e) => setDue(Number(e.target.value))} className="input" /></label>}
        {err && <div className="text-sm text-[#C42B2B]">{err}</div>}
        <button onClick={save} disabled={pending} className="pill-primary w-full justify-center">{pending ? "Saving…" : "Place order"}</button>
        <p className="text-[11px] text-ink-mute">Placing an order reduces stock, updates the customer and runs your workflows (e.g. WhatsApp confirmation).</p>
      </div>
    </div>
  );
}
