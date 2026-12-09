import { eq } from "drizzle-orm";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { Card, PageHeader } from "@/components/ui";
import { LeadForm } from "../LeadForm";
import { createLead } from "../actions";

export default async function NewLead() {
  const { company } = await requireUser();
  const users = await db.query.users.findMany({ where: eq(t.users.companyId, company.id) });
  return (
    <>
      <PageHeader title="New Lead" crumbs={["Sales", "Leads", "New"]} />
      <Card className="max-w-3xl"><LeadForm action={createLead} users={users} submit="Create lead" /></Card>
    </>
  );
}
