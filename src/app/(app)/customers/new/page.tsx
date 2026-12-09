import { eq } from "drizzle-orm";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { Card, PageHeader } from "@/components/ui";
import { CustomerForm } from "../CustomerForm";
import { createCustomer } from "../actions";
export default async function NewCustomer() {
  const { company } = await requireUser();
  const users = await db.query.users.findMany({ where: eq(t.users.companyId, company.id) });
  return (<><PageHeader title="New Customer" crumbs={["Sales", "Customers", "New"]} /><Card className="max-w-3xl"><CustomerForm action={createCustomer} users={users} submit="Create customer" /></Card></>);
}
