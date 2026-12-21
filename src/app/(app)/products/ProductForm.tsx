import { Field } from "@/components/ui";
type P = Partial<{ sku: string; name: string; brand: string | null; category: string | null; unit: string; price: number; gstRate: number; stock: number; mustSell: boolean; active: boolean }>;
export function ProductForm({ action, p = {}, submit, brands = [] }: { action: (f: FormData) => void; p?: P; submit: string; brands?: string[] }) {
  return (
    <form action={action} className="grid md:grid-cols-4 gap-3 items-end">
      <Field label="SKU *"><input name="sku" required defaultValue={p.sku} className="input" /></Field>
      <Field label="Name *" className="md:col-span-2"><input name="name" required defaultValue={p.name} className="input" /></Field>
      <Field label="Brand (used for incentives)"><input name="brand" list="brand-list" defaultValue={p.brand ?? ""} className="input" /><datalist id="brand-list">{brands.map((b) => <option key={b} value={b} />)}</datalist></Field>
      <Field label="Category"><input name="category" defaultValue={p.category ?? ""} className="input" /></Field>
      <Field label="Price (₹, before GST) *"><input name="price" type="number" step="0.01" required defaultValue={p.price} className="input" /></Field>
      <Field label="GST %"><select name="gstRate" defaultValue={String(p.gstRate ?? 18)} className="input">{[0, 5, 12, 18, 28].map((g) => <option key={g} value={g}>{g}%</option>)}</select></Field>
      <Field label="Stock"><input name="stock" type="number" defaultValue={p.stock ?? 0} className="input" /></Field>
      <Field label="Unit"><input name="unit" defaultValue={p.unit ?? "pcs"} className="input" /></Field>
      <label className="flex items-center gap-2 text-sm h-11"><input type="checkbox" name="mustSell" defaultChecked={p.mustSell} className="h-4 w-4 accent-[#1E6BFF]" /> Must-sell item</label>
      <Field label="Status"><select name="active" defaultValue={p.active === false ? "off" : "on"} className="input"><option value="on">Active</option><option value="off">Inactive</option></select></Field>
      <div className="md:col-span-2"><button className="pill-primary">{submit}</button></div>
    </form>
  );
}
