import { requireUser } from "@/lib/auth";
import { Card, PageHeader } from "@/components/ui";
import { ImportForm } from "./ImportForm";
export default async function ImportPage() {
  await requireUser(["ADMIN", "MANAGER"]);
  return (
    <>
      <PageHeader title="Import Data" crumbs={["Insights", "Import"]} />
      <div className="grid xl:grid-cols-2 gap-4">
        <Card title="Upload CSV"><ImportForm /></Card>
        <Card title="Moving from Zoho, Tally or Excel?">
          <div className="text-sm space-y-3 text-ink-soft">
            <p><b className="text-ink">Zoho CRM:</b> Setup → Data Administration → Export → choose Accounts (or Leads) → CSV. Upload it here as “Customers” (or “Leads”). Columns like <i>Account Name, Phone, Billing City, Billing Street</i> are recognised automatically.</p>
            <p><b className="text-ink">Tally:</b> Export your Ledger list and Stock Summary to Excel, save as CSV. Columns like <i>Ledger Name, GSTIN/UIN, Stock Item, Rate, Closing Balance</i> are recognised.</p>
            <p><b className="text-ink">Excel:</b> Use a header row. Customers: <code>name, contact, phone, email, gstin, address, city, lat, lng, type</code>. Products: <code>sku, name, category, price, gst, stock, unit</code>.</p>
            <p>Shops without GPS get their location saved automatically on the salesman’s first visit.</p>
          </div>
        </Card>
      </div>
    </>
  );
}
