"use client";
import { useActionState, useState } from "react";
import { Download } from "lucide-react";
import { importData } from "./actions";
export function ImportForm() {
  const [state, action, pending] = useActionState(importData, null);
  const [kind, setKind] = useState("customers");
  return (
    <form action={action} className="space-y-3">
      <div className="flex gap-2">
        <select name="kind" value={kind} onChange={(e) => setKind(e.target.value)} className="input"><option value="customers">Customers / shops</option><option value="products">Products</option><option value="leads">Leads</option></select>
        <a href={`/api/templates/${kind}`} className="pill-ghost shrink-0"><Download size={15} /> Excel template</a>
      </div>
      <input type="file" name="file" accept=".xlsx,.csv" className="block text-sm file:mr-3 file:rounded-full file:border-0 file:bg-ink file:text-white file:px-4 file:h-9" />
      <details className="text-xs text-ink-mute"><summary className="cursor-pointer">…or paste CSV text</summary>
        <textarea name="csv" rows={5} className="textarea font-mono text-xs mt-2" placeholder={"name,phone,city\nSri Murugan Stores,9840012345,T Nagar"} />
      </details>
      <button disabled={pending} className="pill-primary">{pending ? "Importing…" : "Import"}</button>
      {state && <div className={`text-sm ${state.ok ? "text-[#178A4C]" : "text-[#C42B2B]"}`}>{state.msg}</div>}
      {state?.errors?.length ? <ul className="text-xs text-[#A86A00] list-disc pl-5">{state.errors.map((e) => <li key={e}>{e}</li>)}</ul> : null}
    </form>
  );
}
