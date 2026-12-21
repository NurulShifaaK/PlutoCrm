"use client";
import { useActionState, useState } from "react";
import { createBusinessAction } from "../../actions";

const F = ({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) => (
  <label className={`block ${className}`}><span className="label">{label}</span>{children}</label>
);

export function NewBusinessForm() {
  const [state, action, pending] = useActionState(createBusinessAction, null);
  const [free, setFree] = useState(false);
  return (
    <form action={action} className="grid xl:grid-cols-3 gap-4">
      <div className="card xl:col-span-2 grid md:grid-cols-2 gap-3 content-start">
        <div className="md:col-span-2 font-medium">Business details</div>
        <F label="Business name *"><input name="name" required className="input" /></F>
        <F label="Plan"><select name="plan" defaultValue="PRO" className="input"><option value="BASIC">Basic</option><option value="PRO">Pro</option><option value="PROMAX">Pro Max</option><option value="CUSTOM">Custom</option></select></F>
        <F label="GSTIN"><input name="gstin" className="input" /></F>
        <F label="Phone"><input name="phone" className="input" /></F>
        <F label="Email"><input name="email" type="email" className="input" /></F>
        <F label="State"><input name="state" defaultValue="Tamil Nadu" className="input" /></F>
        <F label="Address" className="md:col-span-2"><input name="address" className="input" /></F>
        <F label="Internal notes" className="md:col-span-2"><textarea name="notes" rows={2} className="textarea" /></F>
        <div className="md:col-span-2 font-medium pt-3 border-t border-line">Their admin login</div>
        <F label="Admin name *"><input name="adminName" required className="input" /></F>
        <F label="Admin email *"><input name="adminEmail" type="email" required className="input" /></F>
        <F label="Admin password *"><input name="adminPassword" type="text" required minLength={6} className="input" placeholder="Share it with them securely" /></F>
      </div>
      <div className="card h-fit space-y-3">
        <div className="font-medium">One-time payment</div>
        <F label="Description"><input name="itemDescription" defaultValue="Pluto CRM – one-time licence & setup" className="input" /></F>
        <F label="Amount (₹, before GST)"><input name="amount" type="number" min={0} step="1" disabled={free} className="input" placeholder="e.g. 25000" /></F>
        <F label="GST %"><select name="taxPct" defaultValue="18" disabled={free} className="input"><option>18</option><option>0</option></select></F>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="free" checked={free} onChange={(e) => setFree(e.target.checked)} className="h-4 w-4 accent-[#1E6BFF]" /> Give it free (complimentary)</label>
        <p className="text-[11px] text-ink-mute">An invoice is created automatically. You can edit the price and lines later, mark it paid, and print the receipt.</p>
        {state?.error && <div className="text-sm text-[#C42B2B]">{state.error}</div>}
        <button disabled={pending} className="pill-primary w-full justify-center">{pending ? "Creating…" : "Create business"}</button>
      </div>
    </form>
  );
}
