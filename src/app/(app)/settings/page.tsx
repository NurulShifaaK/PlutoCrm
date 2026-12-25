import { fmtDate } from "@/lib/format";
import { PERIODS, STATUS_LABEL, type Period } from "@/lib/subscription";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Check, Pencil } from "lucide-react";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { fmtDateTime } from "@/lib/format";
import { PLANS, FEATURES, type PlanId } from "@/lib/plans";
import { Card, PageHeader, Field, StatusBadge, Avatar, Badge } from "@/components/ui";
import { saveCompany, addUser, toggleUser } from "./actions";
import { UserFields, ACCESS } from "./UserFields";

export default async function Settings() {
  const { user, company, superAdmin, access } = await requireUser(["ADMIN", "MANAGER"]);
  const isAdmin = user.role === "ADMIN";
  const users = await db.query.users.findMany({ where: eq(t.users.companyId, company.id), with: { manager: true }, orderBy: [t.users.role, t.users.name] });
  const logs = await db.query.auditLogs.findMany({ where: eq(t.auditLogs.companyId, company.id), orderBy: [desc(t.auditLogs.createdAt)], limit: 15 });
  const managers = users.filter((u) => u.role === "ADMIN" || u.role === "MANAGER");
  const plan = PLANS[company.plan as PlanId];
  return (
    <>
      <PageHeader title="Settings" crumbs={["Insights", "Settings"]} />
      <div className="space-y-4">
        <Card title="Your plan"><div id="plan" />
          <div className="grid md:grid-cols-[260px_1fr] gap-4 items-start">
            <div className="rounded-[20px] bg-ink text-white p-4">
              <div className="text-xs text-white/60">Current plan</div>
              <div className="text-2xl font-semibold mt-1">{plan.name}</div>
              <div className="text-xs text-white/60 mt-1">{PERIODS[company.billingPeriod as Period] ?? "Licence"}</div>
              <div className="text-sm mt-3 pt-3 border-t border-white/15">{access.validUntil ? <>Valid till <b>{fmtDate(access.validUntil)}</b></> : "Never expires"}</div>
              {access.status !== "LIFETIME" && access.status !== "ACTIVE" && <div className="text-xs text-[#FFB4B4] mt-1">{STATUS_LABEL[access.status]}</div>}
            </div>
            <ul className="grid sm:grid-cols-2 gap-1.5 text-sm">{plan.features.map((f) => <li key={f} className="flex gap-1.5"><Check size={15} className="mt-0.5 text-brand shrink-0" />{FEATURES[f]}</li>)}</ul>
          </div>
          <p className="text-xs text-ink-mute mt-3">{superAdmin ? <>Change this business’s plan from the <Link className="text-brand" href={`/platform/businesses/${company.id}`}>Platform panel</Link>.</> : "To upgrade, contact your Pluto provider."}</p>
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
              {isAdmin && <div className="md:col-span-2"><button className="pill-primary">Save</button></div>}
            </form>
          </Card>
          <Card title="Team"><div id="team" />
            <div className="space-y-2.5 mb-5">
              {users.map((u) => (
                <div key={u.id} className={`flex items-center gap-3 ${u.active ? "" : "opacity-50"}`}>
                  <Avatar name={u.name} size={34} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium flex items-center gap-2">{u.name}{u.designation && <Badge tone="violet">{u.designation}</Badge>}</div>
                    <div className="text-[11px] text-ink-mute truncate">{u.email}{u.manager && ` · reports to ${u.manager.name}`}</div>
                  </div>
                  <StatusBadge s={u.role} />
                  {isAdmin && <Link href={`/settings/users/${u.id}`} className="icon-btn h-8 w-8" title="Edit"><Pencil size={13} /></Link>}
                  {isAdmin && u.id !== user.id && <form action={toggleUser.bind(null, u.id, !u.active)}><button className="pill-ghost h-8 text-xs">{u.active ? "Deactivate" : "Activate"}</button></form>}
                </div>
              ))}
            </div>
            {isAdmin && (
              <form action={addUser} className="grid grid-cols-2 gap-2 pt-4 border-t border-line">
                <div className="col-span-2 text-sm font-medium">Add employee</div>
                <UserFields managers={managers} isNew />
                <button className="pill-primary col-span-2 justify-center">Add employee</button>
              </form>
            )}
            <div className="text-[11px] text-ink-mute mt-3 space-y-0.5">{ACCESS.map((a) => <div key={a.v}><b>{a.v === "REP" ? "Field sales" : a.v === "DELIVERY" ? "Delivery" : a.v.charAt(0) + a.v.slice(1).toLowerCase()}:</b> {a.label.split("– ")[1]}</div>)}</div>
          </Card>
        </div>
        <Card title="Audit log">
          <div className="overflow-x-auto -mx-5 -my-2"><table className="tbl">
            <thead><tr><th>When</th><th>User</th><th>Action</th><th>Record</th></tr></thead>
            <tbody>{logs.map((l) => <tr key={l.id}><td>{fmtDateTime(l.createdAt)}</td><td>{users.find((u) => u.id === l.userId)?.name ?? "Platform admin"}</td><td>{l.action}</td><td className="text-ink-soft">{l.entity}</td></tr>)}</tbody>
          </table></div>
        </Card>
      </div>
    </>
  );
}
