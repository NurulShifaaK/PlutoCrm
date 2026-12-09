import { DAYS } from "@/lib/format";
import { Field } from "@/components/ui";
export function BeatForm({ action, b = {}, reps, submit }: { action: (f: FormData) => void; b?: { name?: string; repId?: string | null; dayOfWeek?: number }; reps: { id: string; name: string }[]; submit: string }) {
  return (
    <form action={action} className="grid md:grid-cols-4 gap-3 items-end">
      <Field label="Beat name *" className="md:col-span-2"><input name="name" required defaultValue={b.name} placeholder="e.g. T Nagar – Route A" className="input" /></Field>
      <Field label="Salesman"><select name="repId" defaultValue={b.repId ?? ""} className="input"><option value="">—</option>{reps.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></Field>
      <Field label="Day"><select name="dayOfWeek" defaultValue={b.dayOfWeek ?? 1} className="input">{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></Field>
      <div><button className="pill-primary">{submit}</button></div>
    </form>
  );
}
