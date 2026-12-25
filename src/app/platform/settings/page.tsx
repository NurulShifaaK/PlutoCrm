import { eq } from "drizzle-orm";
import { db, t } from "@/db";
import { requireSuperAdmin } from "@/lib/auth";
import { Card, PageHeader } from "@/components/ui";
import { saveSellerSettings } from "../actions";

export const dynamic = "force-dynamic";

const F = ({ label, name, v, full, area, hint }: { label: string; name: string; v?: string; full?: boolean; area?: boolean; hint?: string }) => (
  <label className={full ? "md:col-span-2 block" : "block"}>
    <span className="label">{label}</span>
    {area ? <textarea name={name} defaultValue={v} rows={3} className="textarea" /> : <input name={name} defaultValue={v} className="input" />}
    {hint && <span className="text-[11px] text-ink-mute">{hint}</span>}
  </label>
);

export default async function PlatformSettings() {
  const { user } = await requireSuperAdmin();
  const row = await db.query.platformSettings.findFirst({ where: eq(t.platformSettings.id, "default") });
  const own = await db.query.companies.findFirst({ where: eq(t.companies.id, user.companyId) });
  const s = { name: own?.name, address: own?.address ?? undefined, state: own?.state ?? undefined, gstin: own?.gstin ?? undefined, phone: own?.phone ?? undefined, email: own?.email ?? undefined, ...(row?.seller ?? {}) };
  return (
    <>
      <PageHeader title="My details" crumbs={["Platform", "My details"]} />
      <form action={saveSellerSettings} className="grid xl:grid-cols-2 gap-4 max-w-6xl">
        <Card title="Your company (printed on every invoice & receipt)">
          <div className="grid md:grid-cols-2 gap-3">
            <F label="Company name" name="name" v={s.name} full />
            <F label="Address" name="address" v={s.address} full area />
            <F label="State" name="state" v={s.state} hint="Same state as customer → CGST + SGST, otherwise IGST" />
            <F label="GSTIN" name="gstin" v={s.gstin} />
            <F label="PAN" name="pan" v={s.pan} />
            <F label="SAC code" name="sac" v={s.sac} hint="e.g. 997331 for software licences" />
            <F label="Phone" name="phone" v={s.phone} />
            <F label="Email" name="email" v={s.email} />
          </div>
        </Card>
        <Card title="Payment details & terms">
          <div className="grid md:grid-cols-2 gap-3">
            <F label="Account name" name="accountName" v={s.accountName} />
            <F label="Bank name" name="bankName" v={s.bankName} />
            <F label="Account number" name="accountNo" v={s.accountNo} />
            <F label="IFSC" name="ifsc" v={s.ifsc} />
            <F label="UPI ID" name="upi" v={s.upi} full />
            <F label="Terms (printed at the bottom)" name="terms" v={s.terms} full area />
            <F label="Authorised signatory" name="signatory" v={s.signatory} full />
          </div>
          <button className="pill-primary mt-4">Save details</button>
        </Card>
      </form>
    </>
  );
}
