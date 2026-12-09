import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { Plus, Zap, RefreshCw } from "lucide-react";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { fmtDateTime } from "@/lib/format";
import { TRIGGERS } from "@/lib/workflows";
import { Card, PageHeader, Badge, StatusBadge } from "@/components/ui";
import { toggleWorkflow, runChecksNow } from "./actions";

export default async function Automation() {
  const { company } = await requireUser();
  const flows = await db.select({ w: t.workflows, runs: sql<number>`(select count(*) from workflow_runs r where r.workflow_id = "workflows"."id")::int`, last: sql<Date | null>`(select max(created_at) from workflow_runs r where r.workflow_id = "workflows"."id")` })
    .from(t.workflows).where(eq(t.workflows.companyId, company.id)).orderBy(t.workflows.createdAt);
  const runs = await db.select({ r: t.workflowRuns, name: t.workflows.name }).from(t.workflowRuns).innerJoin(t.workflows, eq(t.workflows.id, t.workflowRuns.workflowId))
    .where(eq(t.workflows.companyId, company.id)).orderBy(desc(t.workflowRuns.createdAt)).limit(25);
  return (
    <>
      <PageHeader title="Workflows" crumbs={["Automation", "Workflows"]}>
        <form action={runChecksNow}><button className="pill-ghost"><RefreshCw size={15} /> Run scheduled checks now</button></form>
        <Link href="/automation/new" className="pill-primary"><Plus size={16} /> New workflow</Link>
      </PageHeader>
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4 mb-4">
        {flows.map(({ w, runs, last }) => (
          <div key={w.id} className={`card flex flex-col ${w.active ? "" : "opacity-60"}`}>
            <div className="flex items-start justify-between gap-2">
              <span className="h-10 w-10 rounded-full bg-brand-soft text-brand flex items-center justify-center"><Zap size={18} /></span>
              <form action={toggleWorkflow.bind(null, w.id, !w.active)}><button className={`relative h-6 w-11 rounded-full transition ${w.active ? "bg-brand" : "bg-[#D5D8DD]"}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${w.active ? "left-[22px]" : "left-0.5"}`} /></button></form>
            </div>
            <Link href={`/automation/${w.id}`} className="font-medium mt-3 hover:text-brand">{w.name}</Link>
            <div className="text-xs text-ink-soft mt-1">When: {TRIGGERS[w.trigger]?.label}</div>
            <div className="flex flex-wrap gap-1 mt-3">{w.actions.map((a, i) => <Badge key={i} tone={a.type === "AI_CALL" ? "violet" : a.type === "SEND_WHATSAPP" ? "green" : "gray"}>{a.type.replace(/_/g, " ").toLowerCase()}</Badge>)}</div>
            <div className="text-[11px] text-ink-mute mt-auto pt-3">{runs} runs · last {last ? fmtDateTime(last) : "never"}</div>
          </div>
        ))}
      </div>
      <Card title="Recent runs">
        <div className="overflow-x-auto -mx-5 -my-2"><table className="tbl">
          <thead><tr><th>When</th><th>Workflow</th><th>Record</th><th>Status</th><th>Result</th></tr></thead>
          <tbody>{runs.map(({ r, name }) => <tr key={r.id}><td className="whitespace-nowrap">{fmtDateTime(r.createdAt)}</td><td>{name}</td><td className="text-ink-soft">{r.entityType}</td><td><StatusBadge s={r.status === "DONE" ? "SENT" : r.status === "ERROR" ? "FAILED" : "QUEUED"} /></td><td className="text-xs whitespace-pre-line">{r.log}</td></tr>)}</tbody>
        </table></div>
        {!runs.length && <div className="text-sm text-ink-mute text-center py-8">No runs yet. Place an order or press “Run scheduled checks now”.</div>}
      </Card>
    </>
  );
}
