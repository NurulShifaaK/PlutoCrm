import { Field } from "@/components/ui";

export const ACCESS = [
  { v: "ADMIN", label: "Admin – full access, settings, edits" },
  { v: "MANAGER", label: "Manager – office access (no settings)" },
  { v: "REP", label: "Field sales – salesman mobile app" },
  { v: "DELIVERY", label: "Delivery – delivery mobile app" },
];
export const DESIGNATIONS = ["Owner", "ASM", "Sales Officer", "Delivery Executive", "Accountant", "Admin Staff", "Area Manager", "Supervisor"];

type U = Partial<{ name: string; email: string; phone: string | null; role: string; designation: string | null; managerId: string | null; active: boolean }>;
export function UserFields({ u = {}, managers, isNew }: { u?: U; managers: { id: string; name: string }[]; isNew?: boolean }) {
  return (
    <>
      <Field label="Name *"><input name="name" required defaultValue={u.name} className="input" /></Field>
      <Field label="Email (login) *"><input name="email" type="email" required defaultValue={u.email} className="input" /></Field>
      <Field label="Phone (for WhatsApp alerts)"><input name="phone" defaultValue={u.phone ?? ""} className="input" /></Field>
      <Field label={isNew ? "Password (default pluto123)" : "New password (leave empty to keep)"}><input name="password" type="password" autoComplete="new-password" className="input" /></Field>
      <Field label="Role / designation">
        <input name="designation" list="designations" defaultValue={u.designation ?? ""} placeholder="e.g. ASM, Sales Officer, Delivery Executive" className="input" />
        <datalist id="designations">{DESIGNATIONS.map((d) => <option key={d} value={d} />)}</datalist>
      </Field>
      <Field label="Access level"><select name="role" defaultValue={u.role ?? "REP"} className="input">{ACCESS.map((a) => <option key={a.v} value={a.v}>{a.label}</option>)}</select></Field>
      <Field label="Reports to"><select name="managerId" defaultValue={u.managerId ?? ""} className="input"><option value="">—</option>{managers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>
    </>
  );
}
