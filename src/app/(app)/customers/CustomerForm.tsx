import { Field } from "@/components/ui";
type C = Partial<{ name: string; type: string; contactName: string | null; phone: string | null; email: string | null; gstin: string | null; address: string | null; city: string | null; lat: number | null; lng: number | null; creditLimit: number; whatsappOptIn: boolean; ownerId: string | null }>;
export function CustomerForm({ action, c = {}, users, submit }: { action: (f: FormData) => void; c?: C; users: { id: string; name: string }[]; submit: string }) {
  return (
    <form action={action} className="grid md:grid-cols-2 gap-4">
      <Field label="Shop / business name *"><input name="name" required defaultValue={c.name} className="input" /></Field>
      <Field label="Type"><select name="type" defaultValue={c.type ?? "RETAILER"} className="input"><option value="RETAILER">Retailer / shop</option><option value="DISTRIBUTOR">Distributor</option><option value="BUSINESS">Business (B2B)</option></select></Field>
      <Field label="Contact person"><input name="contactName" defaultValue={c.contactName ?? ""} className="input" /></Field>
      <Field label="Phone (WhatsApp)"><input name="phone" defaultValue={c.phone ?? ""} className="input" /></Field>
      <Field label="Email"><input name="email" type="email" defaultValue={c.email ?? ""} className="input" /></Field>
      <Field label="GSTIN"><input name="gstin" defaultValue={c.gstin ?? ""} className="input" /></Field>
      <Field label="Address" className="md:col-span-2"><input name="address" defaultValue={c.address ?? ""} className="input" /></Field>
      <Field label="City / area"><input name="city" defaultValue={c.city ?? ""} className="input" /></Field>
      <Field label="Credit limit (₹)"><input name="creditLimit" type="number" min={0} defaultValue={c.creditLimit ?? 0} className="input" /></Field>
      <Field label="Latitude"><input name="lat" defaultValue={c.lat ?? ""} placeholder="Auto-set on first visit" className="input" /></Field>
      <Field label="Longitude"><input name="lng" defaultValue={c.lng ?? ""} placeholder="Auto-set on first visit" className="input" /></Field>
      <Field label="Account owner (salesman)"><select name="ownerId" defaultValue={c.ownerId ?? ""} className="input"><option value="">—</option>{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></Field>
      <label className="flex items-center gap-2 text-sm mt-6"><input type="checkbox" name="whatsappOptIn" defaultChecked={c.whatsappOptIn ?? true} className="h-4 w-4 accent-[#1E6BFF]" /> Customer agreed to WhatsApp messages & calls</label>
      <div className="md:col-span-2"><button className="pill-primary">{submit}</button></div>
    </form>
  );
}
