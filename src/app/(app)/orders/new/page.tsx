import { and, asc, eq } from "drizzle-orm";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { OrderForm } from "../OrderForm";

export default async function NewOrder({ searchParams }: { searchParams: Promise<{ customerId?: string }> }) {
  const { company } = await requireUser();
  const { customerId } = await searchParams;
  const [customers, products, reps] = await Promise.all([
    db.query.customers.findMany({ where: eq(t.customers.companyId, company.id), orderBy: [asc(t.customers.name)], columns: { id: true, name: true, city: true, ownerId: true } }),
    db.query.products.findMany({ where: and(eq(t.products.companyId, company.id), eq(t.products.active, true)), orderBy: [asc(t.products.name)], columns: { id: true, name: true, price: true, gstRate: true, stock: true, sku: true } }),
    db.query.users.findMany({ where: and(eq(t.users.companyId, company.id), eq(t.users.role, "REP")), columns: { id: true, name: true } }),
  ]);
  return (<><PageHeader title="New Order" crumbs={["Sales", "Orders", "New"]} /><OrderForm customers={customers} products={products} reps={reps} initialCustomer={customerId} /></>);
}
