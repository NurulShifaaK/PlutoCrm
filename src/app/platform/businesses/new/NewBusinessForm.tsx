"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { CheckCircle2, RefreshCw, ArrowRight, Plus } from "lucide-react";
import { createBusinessAction, type CreateBusinessState } from "../../actions";
import { ShareLogin } from "../../ShareLogin";
import { PeriodFields } from "../../PeriodFields";

const F = ({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) => (
  <label className={`block ${className}`}><span className="label">{label}</span>{children}</label>
);
const genPassword = () => {
  const a = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const r = new Uint32Array(10); crypto.getRandomValues(r);
  return Array.from(r, (n) => a[n % a.length]).join("");
};

export function NewBusinessForm() {
  const [state, action, pending] = useActionState<CreateBusinessState, FormData>(createBusinessAction, null);
  const [free, setFree] = useState(false);
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");

  if (state?.ok) {
    return (
      <div className="max-w-2xl mx-auto card space-y-5">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="text-[#178A4C] shrink-0" size={28} />
          <div><div className="text-xl font-semibold">{state.businessName} is ready</div><div className="text-sm text-ink-soft">Their CRM is created with empty data and the plan you chose. Send these login details to {state.adminName}.</div></div>
        </div>
        <ShareLogin businessName={state.businessName!} adminName={state.adminName!} email={state.adminEmail!} password={password} phone={phone} />
        <div className="flex flex-wrap gap-2 pt-3 border-t border-line">
          <Link href={`/platform/businesses/${state.companyId}`} className="pill-ghost">Open business page <ArrowRight size={15} /></Link>
          <a href="/platform/businesses/new" className="pill-ghost"><Plus size={15} /> Create another</a>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="grid xl:grid-cols-3 gap-4">
      <div className="card xl:col-span-2 grid md:grid-cols-2 gap-3 content-start">
        <div className="md:col-span-2 font-medium">Business details</div>
        <F label="Business name *"><input name="name" required className="input" /></F>
        <F label="Plan"><select name="plan" defaultValue="PRO" className="input"><option value="BASIC">Basic</option><option value="PRO">Pro</option><option value="PROMAX">Pro Max</option><option value="CUSTOM">Custom</option></select></F>
        <F label="GSTIN"><input name="gstin" className="input" /></F>
        <F label="Phone (WhatsApp)"><input name="phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="input" /></F>
        <F label="Email"><input name="email" type="email" className="input" /></F>
        <F label="State"><input name="state" defaultValue="Tamil Nadu" className="input" /></F>
        <F label="Address" className="md:col-span-2"><input name="address" className="input" /></F>
        <F label="Internal notes" className="md:col-span-2"><textarea name="notes" rows={2} className="textarea" /></F>
        <div className="md:col-span-2 pt-3 border-t border-line"><div className="font-medium mb-2">Licence</div><PeriodFields /></div>
        <div className="md:col-span-2 pt-3 border-t border-line"><div className="font-medium">Their admin login</div><div className="text-xs text-ink-mute">This person logs in and manages their own CRM – adds staff, products, customers and incentives.</div></div>
        <F label="Admin name *"><input name="adminName" required className="input" /></F>
        <F label="Admin email (login ID) *"><input name="adminEmail" type="email" required className="input" /></F>
        <F label="Password *">
          <div className="flex gap-2">
            <input name="adminPassword" type="text" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="input" placeholder="min 6 characters" />
            <button type="button" onClick={() => setPassword(genPassword())} className="pill-ghost h-11 shrink-0"><RefreshCw size={14} /> Generate</button>
          </div>
        </F>
      </div>
      <div className="card h-fit space-y-3">
        <div className="font-medium">Payment / receipt</div>
        <F label="Description"><input name="itemDescription" defaultValue="Pluto CRM licence & setup" className="input" /></F>
        <F label="Amount (₹, before GST)"><input name="amount" type="number" min={0} step="1" disabled={free} className="input" placeholder="e.g. 25000" /></F>
        <F label="GST %"><select name="taxPct" defaultValue="18" disabled={free} className="input"><option>18</option><option>0</option></select></F>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="free" checked={free} onChange={(e) => setFree(e.target.checked)} className="h-4 w-4 accent-[#1E6BFF]" /> Give it free (complimentary)</label>
        <p className="text-[11px] text-ink-mute">A receipt is created with the licence period on it. Price is your own quote – edit lines, customer details and payment later.</p>
        {state?.error && <div className="text-sm text-[#C42B2B]">{state.error}</div>}
        <button disabled={pending} className="pill-primary w-full justify-center">{pending ? "Creating…" : "Create business & login"}</button>
      </div>
    </form>
  );
}
