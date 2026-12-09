import { desc, eq } from "drizzle-orm";
import { Check } from "lucide-react";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { fmtDateTime } from "@/lib/format";
import { PLANS, FEATURES, type PlanId } from "@/lib/plans";
import { Card, PageHeader, Field, StatusBadge, Avatar } from "@/components/ui";
import { saveCompany, setPlan, addUser, toggleUser } from "./actions";

export default async function Settings() {
  const { user, company } = await requireUser();
  const isAdmin = user.role === "ADMIN";
  const users = await db.query.users.findMany({ where: eq(t.users.companyId, company.id), with: { manager: true }, orderBy: [t.users.role, t.users.name] });
  const logs = await db.query.auditLogs.findMany({ where: eq(t.auditLogs.companyId, company.id), orderBy: [desc(t.auditLogs.createdAt)], limit: 15 });
  const managers = users.filter((u) => u.role !== "REP");
  return (
    <>
      <PageHeader title="Settings" crumbs={["Insights", "Settings"]} />
      <div className="space-y-4">
        <Card title="Plan" className="scroll-mt-4"><div id="plan" />
          <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-3">
            {(Object.keys(PLANS) as PlanId[]).map((p) => {
              const cur = company.plan === p;
              return (
                <div key={p} className={`rounded-[20px] p-4 flex flex-col ${cur ? "bg-ink text-white" : "bg-[#F4F5F7]"}`}>
                  <div className="flex items-center justify-between"><span className="font-semibold text-lg">{PLANS[p].name}</span>{cur && <span className="text-[11px] rounded-full bg-brand px-2 py-0.5">Current</span>}</div>
                  <div className="text-2xl font-semibold mt-1">{PLANS[p].price}<span className="text-xs font-normal opacity-60">{p !== "CUSTOM" && " /user/month"}</span></div>
                  <div className="text-xs opacity-60">{PLANS[p].users}</div>
                  <ul className="mt-3 space-y-1 text-[12px] flex-1">{PLANS[p].features.map((f) => <li key={f} className="flex gap-1.5"><Check size={13} className="mt-0.5 shrink-0" />{FEATURES[f]}</li>)}</ul>
                  {isAdmin && !cur && <form action={setPlan.bind(null, p)} className="mt-3"><button className={cur ? "pill-ghost w-full justify-center h-9" : "pill-primary w-full justify-center h-9"}>Switch to {PLANS[p].name}</button></form>}
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-ink-mute mt-3">Switching here is instant for testing. In production, connect a payment gateway (Razorpay) and change the plan from its webhook.</p>
        </Card>
        <div className="grid xl:grid-cols-2 gap-4">
          <Card title="Company & field rules">
            <form action={saveCompany} className="grid md:grid-cols-2 gap-3">
              <Field label="Company name"><input name="name" defaultValue={company.name} className="input" /></Field>
              <Field label="GSTIN"><input name="gstin" defaultValue={company.gstin ?? ""} className="input" /></Field>
              <Field label="Phone"><input name="phone" defaultValue={company.phone ?? ""} className="input" /></Field>
              <Field label="Email"><input name="email" defaultValue={company.email ?? ""} className="input" /></Field>
              <Field label="Address" className="md:col-span-2"><input name="address" defaultValue={company.address ?? ""} className="input" /></Field>
              <Field label="State"><input name="state" defaultValue={company.state ?? ""} className="input" /></Field>
              <Field label="Check-in distance limit (m)"><input name="geofenceMeters" type="number" defaultValue={company.geofenceMeters} className="input" /></Field>
              <Field label="Shop is “quiet” after (days)"><input name="inactiveDays" type="number" defaultValue={company.inactiveDays} className="input" /></Field>
              <Field label="Work starts at (hour, 24h)"><input name="dayStartHour" type="number" min={5} max={14} defaultValue={company.dayStartHour} className="input" /></Field>
              <Field label="WhatsApp messages / month"><input name="whatsappAllowance" type="number" defaultValue={company.whatsappAllowance} className="input" /></Field>
              <Field label="AI call minutes / month"><input name="aiMinutesAllowance" type="number" defaultValue={company.aiMinutesAllowance} className="input" /></Field>
              {isAdmin && <div className="md:col-span-2"><button className="pill-primary">Save</button></div>}
            </form>
          </Card>
          <Card title="Team">
            <div className="space-y-2 mb-5">
              {users.map((u) => (
                <div key={u.id} className={`flex items-center gap-3 ${u.active ? "" : "opacity-50"}`}>
                  <Avatar name={u.name} size={32} />
                  <div className="flex-1 min-w-0"><div className="text-sm font-medium">{u.name}</div><div className="text-[11px] text-ink-mute">{u.email}{u.manager && ` · reports to ${u.manager.name}`}</div></div>
                  <StatusBadge s={u.role} />
                  {isAdmin && u.id !== user.id && <form action={toggleUser.bind(null, u.id, !u.active)}><button className="pill-ghost h-8 text-xs">{u.active ? "Deactivate" : "Activate"}</button></form>}
                </div>
              ))}
            </div>
            {isAdmin && (
              <form action={addUser} className="grid grid-cols-2 gap-2 pt-4 border-t border-line">
                <input name="name" required placeholder="Name" className="input h-10" />
                <input name="email" type="email" required placeholder="Email" className="input h-10" />
                <input name="phone" placeholder="Phone (for WhatsApp alerts)" className="input h-10" />
                <input name="password" placeholder="Password (default pluto123)" className="input h-10" />
                <select name="role" className="input h-10"><option value="REP">Salesman</option><option value="MANAGER">Manager</option><option value="ADMIN">Admin</option></select>
                <select name="managerId" className="input h-10"><option value="">Reports to…</option>{managers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
                <button className="pill-primary col-span-2 justify-center">Add user</button>
              </form>
            )}
          </Card>
        </div>
        <Card title="Audit log">
          <div className="overflow-x-auto -mx-5 -my-2"><table className="tbl">
            <thead><tr><th>When</th><th>User</th><th>Action</th><th>Record</th></tr></thead>
            <tbody>{logs.map((l) => <tr key={l.id}><td>{fmtDateTime(l.createdAt)}</td><td>{users.find((u) => u.id === l.userId)?.name ?? "System"}</td><td>{l.action}</td><td className="text-ink-soft">{l.entity}</td></tr>)}</tbody>
          </table></div>
        </Card>
      </div>
    </>
  );
}
