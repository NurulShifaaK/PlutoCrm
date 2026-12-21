import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, t } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { Card, PageHeader } from "@/components/ui";
import { CustomerForm } from "../../CustomerForm";
import { updateCustomer } from "../../actions";
export default async function EditCustomer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { company } = await requireAdmin();
  const c = await db.query.customers.findFirst({ where: and(eq(t.customers.id, id), eq(t.customers.companyId, company.id)) });
  if (!c) notFound();
  const users = await db.query.users.findMany({ where: eq(t.users.companyId, company.id) });
  return (<><PageHeader title={`Edit ${c.name}`} crumbs={["Sales", "Customers", "Edit"]} /><Card className="max-w-3xl"><CustomerForm action={updateCustomer.bind(null, id)} c={c} users={users} submit="Save changes" /></Card></>);
}
