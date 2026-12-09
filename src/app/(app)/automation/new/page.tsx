import { requireUser } from "@/lib/auth";
import { hasFeature, type PlanId } from "@/lib/plans";
import { TRIGGERS } from "@/lib/workflows";
import { PageHeader } from "@/components/ui";
import { WorkflowEditor } from "../WorkflowEditor";
export default async function NewWorkflow() {
  const { company } = await requireUser();
  return (<><PageHeader title="New Workflow" crumbs={["Automation", "Workflows", "New"]} />
    <WorkflowEditor id={null} triggers={TRIGGERS} aiCalls={hasFeature(company.plan as PlanId, "aiCalls")} initial={{ name: "", trigger: "ORDER_CREATED", conditions: [], actions: [{ type: "SEND_WHATSAPP", to: "customer", template: "Hi {{customer.name}}, your order {{order.number}} for {{order.total}} is confirmed. Thank you!" }], active: true }} /></>);
}
