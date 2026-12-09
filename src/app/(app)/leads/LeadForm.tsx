import { Field } from "@/components/ui";
type L = { name?: string; businessName?: string | null; phone?: string | null; email?: string | null; city?: string | null; source?: string; value?: number; notes?: string | null; nextFollowUp?: Date | null; ownerId?: string | null };
export const SOURCES = ["Walk-in", "IndiaMart", "JustDial", "Referral", "Website", "WhatsApp", "Field visit", "Trade show"];
export function LeadForm({ action, lead = {}, users, submit }: { action: (f: FormData) => void; lead?: L; users: { id: string; name: string }[]; submit: string }) {
  return (
    <form action={action} className="grid md:grid-cols-2 gap-4">
      <Field label="Contact name *"><input name="name" required defaultValue={lead.name} className="input" /></Field>
      <Field label="Business name"><input name="businessName" defaultValue={lead.businessName ?? ""} className="input" /></Field>
      <Field label="Phone"><input name="phone" defaultValue={lead.phone ?? ""} className="input" /></Field>
      <Field label="Email"><input name="email" type="email" defaultValue={lead.email ?? ""} className="input" /></Field>
      <Field label="City / area"><input name="city" defaultValue={lead.city ?? ""} className="input" /></Field>
      <Field label="Source"><select name="source" defaultValue={lead.source ?? "Walk-in"} className="input">{SOURCES.map((s) => <option key={s}>{s}</option>)}</select></Field>
      <Field label="Expected value (₹)"><input name="value" type="number" min={0} defaultValue={lead.value ?? 0} className="input" /></Field>
      <Field label="Next follow-up"><input name="nextFollowUp" type="date" defaultValue={lead.nextFollowUp ? new Date(lead.nextFollowUp).toISOString().slice(0, 10) : ""} className="input" /></Field>
      <Field label="Owner"><select name="ownerId" defaultValue={lead.ownerId ?? ""} className="input"><option value="">Me</option>{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></Field>
      <Field label="Notes" className="md:col-span-2"><textarea name="notes" rows={3} defaultValue={lead.notes ?? ""} className="textarea" /></Field>
      <div className="md:col-span-2"><button className="pill-primary">{submit}</button></div>
    </form>
  );
}
