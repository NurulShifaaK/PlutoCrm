import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { Trash2 } from "lucide-react";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { hasFeature, type PlanId } from "@/lib/plans";
import { TRIGGERS } from "@/lib/workflows";
import { PageHeader } from "@/components/ui";
import { WorkflowEditor } from "../WorkflowEditor";
import { deleteWorkflow } from "../actions";
export default async function EditWorkflow({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { company } = await requireUser();
  const w = await db.query.workflows.findFirst({ where: and(eq(t.workflows.id, id), eq(t.workflows.companyId, company.id)) });
  if (!w) notFound();
  return (<><PageHeader title={w.name} crumbs={["Automation", "Workflows", "Edit"]}><form action={deleteWorkflow.bind(null, id)}><button className="pill-ghost"><Trash2 size={15} /> Delete</button></form></PageHeader>
    <WorkflowEditor id={id} triggers={TRIGGERS} aiCalls={hasFeature(company.plan as PlanId, "aiCalls")} initial={{ name: w.name, trigger: w.trigger, conditions: w.conditions, actions: w.actions, active: w.active }} /></>);
}
