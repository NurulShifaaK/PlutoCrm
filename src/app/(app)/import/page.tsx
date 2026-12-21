import { requireAdmin } from "@/lib/auth";
import { Card, PageHeader } from "@/components/ui";
import { ImportForm } from "./ImportForm";
export default async function ImportPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="Import & Update Data" crumbs={["Insights", "Import"]} />
      <div className="grid xl:grid-cols-2 gap-4">
        <Card title="Upload Excel"><ImportForm /></Card>
        <Card title="How it works">
          <ol className="text-sm space-y-3 text-ink-soft list-decimal pl-5">
            <li><b className="text-ink">Download the Excel template</b> for customers, products or leads. Fill one row per item. Hover the header cells for help; the second sheet explains every column.</li>
            <li><b className="text-ink">Upload it here.</b> New rows are added.</li>
            <li><b className="text-ink">To update data later</b>, export or re-use the same sheet, change prices, stock, brands, phone numbers…, and upload again. Existing <b>products are matched by SKU</b> and <b>customers by phone</b> (or exact name), and only the filled cells are updated.</li>
            <li>Zoho CRM and Tally exports (.csv) also work: columns like <i>Account Name, Billing City, Ledger Name, Stock Item, Rate</i> are recognised.</li>
          </ol>
          <p className="text-xs text-ink-mute mt-4">Only admins can import. Every import is recorded in the audit log.</p>
        </Card>
      </div>
    </>
  );
}
