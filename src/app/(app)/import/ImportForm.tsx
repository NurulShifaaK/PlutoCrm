"use client";
import { useActionState } from "react";
import { importData } from "./actions";
export function ImportForm() {
  const [state, action, pending] = useActionState(importData, null);
  return (
    <form action={action} className="space-y-3">
      <select name="kind" className="input"><option value="customers">Customers / shops</option><option value="products">Products</option><option value="leads">Leads</option></select>
      <input type="file" name="file" accept=".csv,text/csv" className="block text-sm file:mr-3 file:rounded-full file:border-0 file:bg-ink file:text-white file:px-4 file:h-9" />
      <div className="text-xs text-ink-mute">…or paste CSV text:</div>
      <textarea name="csv" rows={6} className="textarea font-mono text-xs" placeholder={"name,phone,city,gstin\nSri Murugan Stores,9840012345,T Nagar,"} />
      <button disabled={pending} className="pill-primary">{pending ? "Importing…" : "Import"}</button>
      {state && <div className={`text-sm ${state.ok ? "text-[#178A4C]" : "text-[#C42B2B]"}`}>{state.msg}</div>}
    </form>
  );
}
