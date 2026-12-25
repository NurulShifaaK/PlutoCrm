import { asc } from "drizzle-orm";
import { db, t } from "@/db";
import { requireSuperAdmin } from "@/lib/auth";
import { todayIST } from "@/lib/format";
import { PageHeader } from "@/components/ui";
import { InvoiceEditor } from "../InvoiceEditor";
export default async function NewInvoice({ searchParams }: { searchParams: Promise<{ companyId?: string }> }) {
  await requireSuperAdmin();
  const { companyId } = await searchParams;
  const companies = (await db.query.companies.findMany({ columns: { id: true, name: true, address: true, state: true, gstin: true, phone: true, email: true }, with: { users: { columns: { name: true, role: true } } }, orderBy: [asc(t.companies.name)] }))
    .map(({ users, ...c }) => ({ ...c, contact: users.find((u) => u.role === "ADMIN")?.name ?? null }));
  return (<><PageHeader title="New Invoice" crumbs={["Platform", "Invoices", "New"]} />
    <InvoiceEditor id={null} companies={companies} initial={{ companyId: companyId ?? companies[0]?.id ?? "", items: [{ description: "Pluto CRM – one-time licence & setup", qty: 1, price: 0 }], discount: 0, taxPct: 18, notes: "", issueDate: todayIST(), free: false }} /></>);
}
