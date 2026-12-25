import { and, eq, sql } from "drizzle-orm";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import { hasFeature, type PlanId } from "@/lib/plans";
import { backToPlatform } from "../platform/actions";
import { PlanBanner } from "@/components/PlanBanner";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, company, superAdmin, impersonating, access } = await requireUser(["ADMIN", "MANAGER"]);
  const plan = company.plan as PlanId;
  const locked = [
    !hasFeature(plan, "beats") && "/field/beats",
    !hasFeature(plan, "liveMap") && "/field/map",
    !hasFeature(plan, "targets") && "/targets",
  ].filter(Boolean) as string[];
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(t.tasks)
    .where(and(eq(t.tasks.companyId, company.id), eq(t.tasks.status, "OPEN"), eq(t.tasks.assigneeId, user.id)));
  return (
    <div className="p-3 min-h-screen">
      <div className="flex min-h-[calc(100vh-24px)] rounded-[28px] bg-white">
        <Sidebar firstName={user.name.split(" ")[0]} locked={locked} plan={plan} superAdmin={superAdmin} isAdmin={user.role === "ADMIN"} />
        <main className="flex-1 min-w-0 bg-[#F1F2F4] rounded-[28px] lg:rounded-l-[28px] lg:my-0 m-0">
          {impersonating && (
            <div className="mx-6 mt-4 rounded-2xl bg-ink text-white px-4 py-2.5 text-sm flex items-center gap-3">
              <span>You are inside <b>{company.name}</b> as platform admin.</span>
              <form action={backToPlatform} className="ml-auto"><button className="pill-primary h-8 text-xs">Back to Platform</button></form>
            </div>
          )}
          <PlanBanner access={access} />
          <TopBar name={user.name} email={user.email} openTasks={n} />
          <div className="px-6 pb-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
