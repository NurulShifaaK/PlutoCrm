import { requireSuperAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { NewBusinessForm } from "./NewBusinessForm";
export default async function NewBusiness() {
  await requireSuperAdmin();
  return (<><PageHeader title="New Business" crumbs={["Platform", "Businesses", "New"]} /><NewBusinessForm /></>);
}
