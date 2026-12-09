import Link from "next/link";
import { and, asc, desc, eq } from "drizzle-orm";
import { Check } from "lucide-react";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { Card, PageHeader, Badge, Tabs } from "@/components/ui";
import { createTask, toggleTask } from "./actions";

export default async function Tasks({ searchParams }: { searchParams: Promise<{ status?: string; mine?: string; leadId?: string }> }) {
  const { user, company } = await requireUser();
  const sp = await searchParams;
  const status = sp.status === "DONE" ? "DONE" : "OPEN";
  const list = await db.query.tasks.findMany({ where: and(eq(t.tasks.companyId, company.id), eq(t.tasks.status, status), sp.mine ? eq(t.tasks.assigneeId, user.id) : undefined),
    with: { assignee: true, customer: true, lead: true }, orderBy: status === "OPEN" ? [asc(t.tasks.dueAt)] : [desc(t.tasks.dueAt)], limit: 200 });
  const users = await db.query.users.findMany({ where: eq(t.users.companyId, company.id) });
  const customers = await db.query.customers.findMany({ where: eq(t.customers.companyId, company.id), columns: { id: true, name: true }, orderBy: [asc(t.customers.name)] });
  const now = new Date();
  return (
    <>
      <PageHeader title="Tasks & Follow-ups" crumbs={["Automation", "Tasks"]} />
      <Card title="New task" className="mb-4">
        <form action={createTask} className="grid md:grid-cols-6 gap-2 items-end">
          <input name="title" required placeholder="What needs to be done?" className="input md:col-span-2" />
          <select name="assigneeId" defaultValue={user.id} className="input">{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
          <select name="customerId" className="input"><option value="">No customer</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <input name="dueAt" type="date" className="input" />
          {sp.leadId && <input type="hidden" name="leadId" value={sp.leadId} />}
          <div className="flex gap-2"><select name="priority" className="input"><option>NORMAL</option><option>HIGH</option></select><button className="pill-primary">Add</button></div>
        </form>
      </Card>
      <Tabs active={status === "DONE" ? "Done" : sp.mine ? "Mine" : "Open"} items={[{ href: "/tasks", label: "Open" }, { href: "/tasks?mine=1", label: "Mine" }, { href: "/tasks?status=DONE", label: "Done" }]} />
      <Card>
        <div className="divide-y divide-[#F0F1F3]">
          {list.map((tk) => {
            const late = tk.status === "OPEN" && tk.dueAt && tk.dueAt < now;
            return (
              <div key={tk.id} className="flex items-center gap-3 py-3">
                <form action={toggleTask.bind(null, tk.id, tk.status === "OPEN")}><button className={`h-6 w-6 rounded-full border-2 flex items-center justify-center ${tk.status === "DONE" ? "bg-brand border-brand text-white" : "border-[#C9CDD3] hover:border-brand"}`}>{tk.status === "DONE" && <Check size={13} />}</button></form>
                <div className="flex-1 min-w-0">
                  <div className={`text-sm ${tk.status === "DONE" ? "line-through text-ink-mute" : ""}`}>{tk.title}</div>
                  <div className="text-[11px] text-ink-mute">{tk.assignee?.name ?? "Unassigned"}{tk.customer && <> · <Link className="hover:text-brand" href={`/customers/${tk.customer.id}`}>{tk.customer.name}</Link></>}{tk.lead && <> · <Link className="hover:text-brand" href={`/leads/${tk.lead.id}`}>{tk.lead.businessName ?? tk.lead.name}</Link></>}</div>
                </div>
                {tk.source === "workflow" && <Badge tone="violet">Auto</Badge>}
                {tk.priority === "HIGH" && <Badge tone="red">High</Badge>}
                <span className={`text-xs w-24 text-right ${late ? "text-[#C42B2B] font-semibold" : "text-ink-soft"}`}>{fmtDate(tk.dueAt)}</span>
              </div>
            );
          })}
          {!list.length && <div className="text-center text-sm text-ink-mute py-10">Nothing here.</div>}
        </div>
      </Card>
    </>
  );
}
