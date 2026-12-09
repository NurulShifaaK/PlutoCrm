import { and, eq } from "drizzle-orm";
import { db, t } from "@/db";
import { requireFeature } from "@/lib/auth";
import { Card, PageHeader } from "@/components/ui";
import { BeatForm } from "../BeatForm";
import { createBeat } from "../actions";
export default async function NewBeat() {
  const { company } = await requireFeature("beats");
  const reps = await db.query.users.findMany({ where: and(eq(t.users.companyId, company.id), eq(t.users.role, "REP")) });
  return (<><PageHeader title="New Beat" crumbs={["Field", "Beats", "New"]} /><Card><BeatForm action={createBeat} reps={reps} submit="Create beat" /></Card></>);
}
