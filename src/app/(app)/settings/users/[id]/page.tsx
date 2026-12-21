import { notFound } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import { db, t } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { Card, PageHeader } from "@/components/ui";
import { UserFields } from "../../UserFields";
import { updateUser } from "../../actions";

export default async function EditUser({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { company } = await requireAdmin();
  const u = await db.query.users.findFirst({ where: and(eq(t.users.id, id), eq(t.users.companyId, company.id)) });
  if (!u) notFound();
  const managers = await db.query.users.findMany({ where: and(eq(t.users.companyId, company.id), ne(t.users.id, id), ne(t.users.role, "REP"), ne(t.users.role, "DELIVERY")) });
  return (
    <>
      <PageHeader title={`Edit ${u.name}`} crumbs={["Settings", "Team", u.name]} />
      <Card className="max-w-3xl">
        <form action={updateUser.bind(null, id)} className="grid md:grid-cols-2 gap-3">
          <UserFields u={u} managers={managers} />
          <label className="flex items-center gap-2 text-sm mt-6"><input type="checkbox" name="active" defaultChecked={u.active} className="h-4 w-4 accent-[#1E6BFF]" /> Active (can log in)</label>
          <div className="md:col-span-2"><button className="pill-primary">Save changes</button></div>
        </form>
      </Card>
    </>
  );
}
