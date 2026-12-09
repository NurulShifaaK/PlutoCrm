import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { Phone, MessageCircle, UserCheck, Trash2 } from "lucide-react";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { inr, fmtDateTime, fmtDate } from "@/lib/format";
import { Card, PageHeader, StatusBadge } from "@/components/ui";
import { LeadForm } from "../LeadForm";
import { updateLead, setLeadStatus, convertLead, deleteLead, addLeadNote } from "../actions";

const STAGES = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "WON", "LOST"];

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { company } = await requireUser();
  const lead = await db.query.leads.findFirst({ where: and(eq(t.leads.id, id), eq(t.leads.companyId, company.id)), with: { owner: true } });
  if (!lead) notFound();
  const users = await db.query.users.findMany({ where: eq(t.users.companyId, company.id) });
  const acts = await db.query.activities.findMany({ where: eq(t.activities.leadId, id), with: { user: true }, orderBy: [desc(t.activities.createdAt)], limit: 30 });
  const tasks = await db.query.tasks.findMany({ where: eq(t.tasks.leadId, id), orderBy: [desc(t.tasks.createdAt)] });
  const phone = lead.phone?.replace(/\D/g, "");
  return (
    <>
      <PageHeader title={lead.businessName ?? lead.name} crumbs={["Sales", "Leads", lead.name]}>
        {phone && <a href={`tel:${phone}`} className="pill-ghost"><Phone size={15} /> Call</a>}
        {phone && <a target="_blank" href={`https://wa.me/${phone.length === 10 ? "91" + phone : phone}`} className="pill-ghost"><MessageCircle size={15} /> WhatsApp</a>}
        <form action={convertLead.bind(null, id)}><button className="pill-primary"><UserCheck size={15} /> {lead.customerId ? "Open customer" : "Convert to customer"}</button></form>
        <form action={deleteLead.bind(null, id)}><button className="icon-btn" title="Delete"><Trash2 size={15} /></button></form>
      </PageHeader>
      <div className="card mb-4 flex flex-wrap items-center gap-2">
        <span className="text-sm text-ink-soft mr-2">Stage</span>
        {STAGES.map((s) => (
          <form key={s} action={setLeadStatus.bind(null, id, s)}>
            <button className={lead.status === s ? "pill-dark h-9" : "pill-soft h-9"}>{s.charAt(0) + s.slice(1).toLowerCase()}</button>
          </form>
        ))}
        <span className="ml-auto text-sm">Value <b>{inr(lead.value)}</b> · Created {fmtDate(lead.createdAt)}</span>
      </div>
      <div className="grid xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2" title="Details"><LeadForm action={updateLead.bind(null, id)} lead={lead} users={users} submit="Save changes" /></Card>
        <div className="space-y-4">
          <Card title="Activity">
            <form action={addLeadNote.bind(null, id)} className="flex gap-2 mb-4"><input name="note" placeholder="Add a note or call summary…" className="input" /><button className="pill-dark">Add</button></form>
            <div className="space-y-3">
              {acts.map((a) => (
                <div key={a.id} className="text-sm border-l-2 border-brand pl-3">
                  <div>{a.message}</div>
                  <div className="text-[11px] text-ink-mute">{a.user?.name ?? "System"} · {fmtDateTime(a.createdAt)}</div>
                </div>
              ))}
              {!acts.length && <div className="text-sm text-ink-mute">No activity yet.</div>}
            </div>
          </Card>
          <Card title="Tasks" action={<Link href={`/tasks?leadId=${id}`} className="pill-ghost h-8 text-xs">Add</Link>}>
            {tasks.map((tk) => <div key={tk.id} className="flex justify-between text-sm py-1.5"><span>{tk.title}</span><StatusBadge s={tk.status} /></div>)}
            {!tasks.length && <div className="text-sm text-ink-mute">No tasks.</div>}
          </Card>
        </div>
      </div>
    </>
  );
}
