"use client";
import { useState } from "react";

type R = { name?: string; type?: string; appliesTo?: string; scopeType?: string; scopeValue?: string | null; pct?: number | null; amount?: number | null; threshold?: number | null; partialAmount?: number | null; windowDays?: number | null; split?: string | null };

function F({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return <label className="block"><span className="label">{label}</span>{children}{hint && <span className="text-[11px] text-ink-mute mt-1 block">{hint}</span>}</label>;
}

export function RuleForm({ action, rule = {}, types, appliesTo, brands, categories, products, designations, submit }: {
  action: (f: FormData) => void; rule?: R; submit: string;
  types: Record<string, { label: string; help: string }>; appliesTo: Record<string, string>;
  brands: string[]; categories: string[]; products: { id: string; name: string }[]; designations: string[];
}) {
  const [type, setType] = useState(rule.type ?? "PRODUCT_PCT");
  const [scopeType, setScopeType] = useState(rule.scopeType ?? "ALL");
  const usesScope = ["PRODUCT_PCT", "TARGET_BONUS", "ABOVE_TARGET_PCT", "SLAB"].includes(type);
  return (
    <form action={action} className="grid md:grid-cols-4 gap-3 items-start">
      <F label="Name"><input name="name" defaultValue={rule.name ?? ""} required placeholder="e.g. Jayam target" className="input" /></F>
      <F label="Type"><select name="type" value={type} onChange={(e) => setType(e.target.value)} className="input">{Object.entries(types).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></F>
      <F label="For">
        <select name="appliesTo" defaultValue={rule.appliesTo ?? (type === "DELIVERY_TAT" ? "DELIVERY" : "SALES")} className="input">
          {Object.entries(appliesTo).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          {designations.map((d) => <option key={d} value={`designation:${d}`}>Only {d}</option>)}
        </select>
      </F>
      <div className="text-[12px] text-ink-soft md:pt-6">{types[type]?.help}</div>

      {usesScope && <>
        <F label="Counts sales of">
          <select name="scopeType" value={scopeType} onChange={(e) => setScopeType(e.target.value)} className="input">
            <option value="ALL">All products</option><option value="BRAND">One brand</option><option value="CATEGORY">One category</option><option value="PRODUCT">One product</option>
          </select>
        </F>
        {scopeType !== "ALL" && (
          <F label={scopeType === "BRAND" ? "Brand" : scopeType === "CATEGORY" ? "Category" : "Product"}>
            {scopeType === "PRODUCT"
              ? <select name="scopeValue" defaultValue={rule.scopeValue ?? ""} className="input">{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
              : <><input name="scopeValue" list={`dl-${scopeType}`} defaultValue={rule.scopeValue ?? ""} className="input" placeholder="Type or pick" />
                <datalist id={`dl-${scopeType}`}>{(scopeType === "BRAND" ? brands : categories).map((b) => <option key={b} value={b} />)}</datalist></>}
          </F>
        )}
      </>}

      {(type === "PRODUCT_PCT" || type === "ABOVE_TARGET_PCT") && <F label="Percent %"><input name="pct" type="number" step="0.01" defaultValue={rule.pct ?? ""} className="input" /></F>}
      {type !== "PRODUCT_PCT" && type !== "ABOVE_TARGET_PCT" && <F label="Amount ₹"><input name="amount" type="number" step="1" defaultValue={rule.amount ?? ""} className="input" /></F>}
      {type === "TARGET_BONUS" && <F label="Sales target ₹"><input name="threshold" type="number" defaultValue={rule.threshold ?? ""} className="input" /></F>}
      {type === "ABOVE_TARGET_PCT" && <F label="Starts after sales of ₹"><input name="threshold" type="number" defaultValue={rule.threshold ?? ""} className="input" /></F>}
      {type === "SLAB" && <>
        <F label="Slab sales value ₹"><input name="threshold" type="number" defaultValue={rule.threshold ?? ""} className="input" /></F>
        <F label="Period (days)"><input name="windowDays" type="number" defaultValue={rule.windowDays ?? 10} className="input" /></F>
      </>}
      {type === "ATTENDANCE" && <F label="Amount with 1 day leave ₹"><input name="partialAmount" type="number" defaultValue={rule.partialAmount ?? ""} className="input" /></F>}
      {type === "COLLECTION" && <F label="Collection needed %" hint="100 = everything billed this month collected"><input name="threshold" type="number" step="0.1" defaultValue={rule.threshold ?? 100} className="input" /></F>}
      {type === "DELIVERY_TAT" && <F label="Deliver within (hours)"><input name="threshold" type="number" defaultValue={rule.threshold ?? 48} className="input" /></F>}
      <F label="Split (optional)" hint='e.g. "50,25,25" shows the payout in parts'><input name="split" defaultValue={rule.split ?? ""} className="input" /></F>
      <div className="md:col-span-4"><button className="pill-primary">{submit}</button></div>
    </form>
  );
}
