import Link from "next/link";
import { and, asc, eq, gte, inArray, isNotNull, lt, sql } from "drizzle-orm";
import { Download, Check, Trash2, Pencil, Sparkles } from "lucide-react";
import { db, t } from "@/db";
import { requireFeature } from "@/lib/auth";
import { inr, monthIST, startOfMonthIST } from "@/lib/format";
import { computePayouts, RULE_TYPES, APPLIES_TO } from "@/lib/incentives";
import { Card, PageHeader, Avatar, Progress, Badge, Tabs } from "@/components/ui";
import { RuleForm } from "./RuleForm";
import { saveTarget, saveRule, toggleRule, deleteRule, loadSamplePolicy, setAward } from "./actions";

export const dynamic = "force-dynamic";

export default async function Targets({ searchParams }: { searchParams: Promise<{ month?: string; tab?: string; edit?: string }> }) {
  const { company, user } = await requireFeature("targets");
  const isAdmin = user.role === "ADMIN";
  const sp = await searchParams;
  const month = sp.month ?? monthIST();
  const tab = sp.tab ?? "payouts";
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - i, 15); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; });
  const q = (x: Record<string, string>) => `/targets?${new URLSearchParams({ month, ...x })}`;

  const rules = await db.query.incentiveRules.findMany({ where: eq(t.incentiveRules.companyId, company.id), orderBy: [asc(t.incentiveRules.sortOrder), asc(t.incentiveRules.createdAt)] });

  return (
    <>
      <PageHeader title="Targets & Incentives" crumbs={["Field", "Targets", month]}>
        <form className="flex gap-2"><input type="hidden" name="tab" value={tab} /><select name="month" defaultValue={month} className="input h-10 rounded-full w-40">{months.map((m) => <option key={m}>{m}</option>)}</select><button className="pill-dark">Go</button></form>
        <a href={`/api/export/incentives?month=${month}`} className="pill-ghost"><Download size={15} /> Payout sheet</a>
      </PageHeader>
      <Tabs active={tab === "rules" ? "Incentive rules" : tab === "targets" ? "Sales targets" : "Payouts"} items={[
        { href: q({ tab: "payouts" }), label: "Payouts" }, { href: q({ tab: "rules" }), label: "Incentive rules", count: rules.length }, { href: q({ tab: "targets" }), label: "Sales targets" },
      ]} />
      {tab === "rules" ? <RulesTab rules={rules} isAdmin={isAdmin} companyId={company.id} edit={sp.edit} month={month} />
        : tab === "targets" ? <TargetsTab companyId={company.id} month={month} isAdmin={isAdmin} />
          : <PayoutsTab companyId={company.id} month={month} isAdmin={isAdmin} hasRules={rules.length > 0} />}
    </>
  );
}

async function PayoutsTab({ companyId, month, isAdmin, hasRules }: { companyId: string; month: string; isAdmin: boolean; hasRules: boolean }) {
  if (!hasRules) return (
    <Card>
      <div className="text-center py-10">
        <div className="text-lg font-medium">No incentive rules yet</div>
        <p className="text-sm text-ink-soft mt-1 max-w-lg mx-auto">Add your incentive policy once (product-based, collection, attendance, delivery…). Pluto then calculates every person’s incentive automatically from their orders, payments, attendance and deliveries.</p>
        {isAdmin && <div className="flex justify-center gap-2 mt-5">
          <form action={loadSamplePolicy}><button className="pill-primary"><Sparkles size={15} /> Load the sample policy (Jayam sheet)</button></form>
          <Link href={`/targets?tab=rules&month=${month}`} className="pill-ghost">Create my own rules</Link>
        </div>}
      </div>
    </Card>
  );
  const payouts = (await computePayouts(companyId, month)).filter((p) => p.lines.length > 0);
  const total = payouts.reduce((s, p) => s + p.total, 0);
  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <div className="card-dark"><div className="text-sm text-white/70">Total incentives ({month})</div><div className="text-3xl font-semibold mt-1">{inr(total)}</div></div>
        <div className="card"><div className="text-sm text-ink-soft">People earning</div><div className="text-3xl font-semibold mt-1">{payouts.filter((p) => p.total > 0).length}<span className="text-base text-ink-mute"> / {payouts.length}</span></div></div>
        <div className="card lg:col-span-2 text-xs text-ink-soft leading-relaxed">Calculated live from orders (sales value before GST, cancelled orders excluded), payments, attendance (Mon–Sat) and delivery times. For the current month the numbers grow day by day. “Split” shows how a payout divides (e.g. 50/25/25).</div>
      </div>
      <div className="grid xl:grid-cols-2 gap-4">
        {payouts.sort((a, b) => b.total - a.total).map((p) => (
          <Card key={p.user.id} title={<span className="flex items-center gap-2"><Avatar name={p.user.name} size={30} />{p.user.name}{p.user.designation && <Badge>{p.user.designation}</Badge>}</span>}
            action={<span className="text-xl font-semibold">{inr(p.total)}</span>}>
            <table className="tbl">
              <thead><tr><th>Incentive</th><th>How it was calculated</th><th className="text-right">Earned</th></tr></thead>
              <tbody>
                {p.lines.map((l) => (
                  <tr key={l.ruleId}>
                    <td className="font-medium whitespace-nowrap">{l.name}</td>
                    <td className="text-xs text-ink-soft">
                      {l.basis}
                      {l.progress != null && <div className="mt-1.5 max-w-[220px]"><Progress value={l.progress} tone={l.earned > 0 ? "green" : "blue"} /></div>}
                      {l.split && <div className="mt-1 text-[11px]">Split: {l.split.map((s) => `${s.pct}% = ${inr(s.amount)}`).join(" · ")}</div>}
                      {l.manual && isAdmin && (
                        <form action={setAward.bind(null, l.ruleId, p.user.id, month, !l.manual.approved)} className="mt-1.5">
                          <button className={l.manual.approved ? "pill-dark h-7 text-xs" : "pill-ghost h-7 text-xs"}><Check size={12} /> {l.manual.approved ? "Approved – click to undo" : "Approve"}</button>
                        </form>
                      )}
                    </td>
                    <td className={`text-right font-semibold ${l.earned > 0 ? "text-[#178A4C]" : "text-ink-mute"}`}>{inr(l.earned)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        ))}
      </div>
    </>
  );
}

async function RulesTab({ rules, isAdmin, companyId, edit, month }: { rules: (typeof t.incentiveRules.$inferSelect)[]; isAdmin: boolean; companyId: string; edit?: string; month: string }) {
  const [brands, categories, products, desig] = await Promise.all([
    db.selectDistinct({ v: t.products.brand }).from(t.products).where(and(eq(t.products.companyId, companyId), isNotNull(t.products.brand))),
    db.selectDistinct({ v: t.products.category }).from(t.products).where(and(eq(t.products.companyId, companyId), isNotNull(t.products.category))),
    db.query.products.findMany({ where: eq(t.products.companyId, companyId), columns: { id: true, name: true }, orderBy: [asc(t.products.name)] }),
    db.selectDistinct({ v: t.users.designation }).from(t.users).where(and(eq(t.users.companyId, companyId), isNotNull(t.users.designation))),
  ]);
  const formProps = { types: RULE_TYPES, appliesTo: APPLIES_TO, brands: brands.map((b) => b.v!), categories: categories.map((c) => c.v!), products, designations: desig.map((d) => d.v!) };
  const editing = rules.find((r) => r.id === edit);
  const scopeText = (r: (typeof rules)[0]) => r.scopeType === "ALL" ? "All products" : r.scopeType === "PRODUCT" ? products.find((p) => p.id === r.scopeValue)?.name ?? "Product" : `${r.scopeType === "BRAND" ? "Brand" : "Category"}: ${r.scopeValue}`;
  const ruleText = (r: (typeof rules)[0]) => {
    switch (r.type) {
      case "PRODUCT_PCT": return `${r.pct}% of sales`;
      case "TARGET_BONUS": return `${inr(r.amount ?? 0)} at ${inr(r.threshold ?? 0)} sales`;
      case "ABOVE_TARGET_PCT": return `${r.pct}% on every ₹1 lakh after ${inr(r.threshold ?? 0)}`;
      case "SLAB": return `${inr(r.amount ?? 0)} per ${r.windowDays} days when sales ≥ ${inr(r.threshold ?? 0)}`;
      case "ATTENDANCE": return `${inr(r.amount ?? 0)} full · ${inr(r.partialAmount ?? 0)} with 1 day leave`;
      case "COLLECTION": return `${inr(r.amount ?? 0)} at ${r.threshold}% collection`;
      case "DELIVERY_TAT": return `${inr(r.amount ?? 0)} if all delivered within ${r.threshold} hrs`;
      case "MANUAL": return `${inr(r.amount ?? 0)} when approved`;
    }
  };
  return (
    <div className="space-y-4">
      {isAdmin && (
        <Card title={editing ? `Edit: ${editing.name}` : "Add incentive rule"} action={editing && <Link href={`/targets?tab=rules&month=${month}`} className="pill-ghost h-8 text-xs">Cancel edit</Link>}>
          <RuleForm key={editing?.id ?? "new"} action={saveRule.bind(null, editing?.id ?? null)} rule={editing} submit={editing ? "Save rule" : "Add rule"} {...formProps} />
        </Card>
      )}
      <Card title="Your incentive policy" action={isAdmin && !rules.length && <form action={loadSamplePolicy}><button className="pill-primary h-9"><Sparkles size={14} /> Load sample policy</button></form>}>
        <div className="overflow-x-auto -mx-5 -my-2"><table className="tbl">
          <thead><tr><th>Name</th><th>Type</th><th>Counts</th><th>Rule</th><th>For</th><th>Split</th><th></th></tr></thead>
          <tbody>{rules.map((r) => (
            <tr key={r.id} className={r.active ? "" : "opacity-50"}>
              <td className="font-medium">{r.name}</td>
              <td className="text-xs">{RULE_TYPES[r.type]?.label}</td>
              <td className="text-xs">{["PRODUCT_PCT", "TARGET_BONUS", "ABOVE_TARGET_PCT", "SLAB"].includes(r.type) ? scopeText(r) : "—"}</td>
              <td className="text-xs">{ruleText(r)}</td>
              <td className="text-xs">{r.appliesTo.startsWith("designation:") ? r.appliesTo.slice(12) : APPLIES_TO[r.appliesTo] ?? r.appliesTo}</td>
              <td className="text-xs">{r.split ?? "—"}</td>
              <td className="text-right whitespace-nowrap">{isAdmin && <span className="inline-flex gap-1">
                <Link href={`/targets?tab=rules&month=${month}&edit=${r.id}`} className="icon-btn h-8 w-8"><Pencil size={13} /></Link>
                <form action={toggleRule.bind(null, r.id, !r.active)}><button className="pill-ghost h-8 text-xs">{r.active ? "Turn off" : "Turn on"}</button></form>
                <form action={deleteRule.bind(null, r.id)}><button className="icon-btn h-8 w-8"><Trash2 size={13} /></button></form>
              </span>}</td>
            </tr>))}</tbody>
        </table></div>
        {!rules.length && <div className="text-sm text-ink-mute text-center py-8">No rules yet.</div>}
        <p className="text-[11px] text-ink-mute mt-4">Brand-based rules use the <b>Brand</b> field on each product (Products page or Excel import). Sales are counted for the salesman on the order.</p>
      </Card>
    </div>
  );
}

async function TargetsTab({ companyId, month, isAdmin }: { companyId: string; month: string; isAdmin: boolean }) {
  const from = startOfMonthIST(month);
  const to = new Date(from); to.setMonth(to.getMonth() + 1);
  const elapsed = Math.min(1, Math.max(0, (Date.now() - from.getTime()) / (to.getTime() - from.getTime())));
  const reps = await db.query.users.findMany({ where: and(eq(t.users.companyId, companyId), inArray(t.users.role, ["REP", "MANAGER"]), eq(t.users.active, true)) });
  const targets = await db.query.targets.findMany({ where: and(eq(t.targets.companyId, companyId), eq(t.targets.month, month)) });
  const sales = await db.select({ repId: t.orders.repId, v: sql<number>`sum(${t.orders.subtotal})::float` }).from(t.orders)
    .where(and(eq(t.orders.companyId, companyId), gte(t.orders.createdAt, from), lt(t.orders.createdAt, to), sql`${t.orders.status} <> 'CANCELLED'`)).groupBy(t.orders.repId);
  const visits = await db.select({ repId: t.visits.repId, n: sql<number>`count(*)::int` }).from(t.visits)
    .where(and(eq(t.visits.companyId, companyId), gte(t.visits.checkInAt, from), lt(t.visits.checkInAt, to))).groupBy(t.visits.repId);
  return (
    <>
      <p className="text-sm text-ink-soft mb-3">Set each person’s overall monthly sales target (value before GST) and visit target. Brand targets with bonuses are set as <b>Incentive rules</b>.</p>
      <div className="grid lg:grid-cols-2 gap-4">
        {reps.map((r) => {
          const tg = targets.find((x) => x.userId === r.id);
          const s = sales.find((x) => x.repId === r.id)?.v ?? 0;
          const v = visits.find((x) => x.repId === r.id)?.n ?? 0;
          const pct = tg?.salesAmount ? (s / tg.salesAmount) * 100 : 0;
          const onTrack = pct >= elapsed * 100;
          return (
            <Card key={r.id} title={<span className="flex items-center gap-2"><Avatar name={r.name} size={30} />{r.name}{r.designation && <Badge>{r.designation}</Badge>}</span>} action={tg?.salesAmount ? <Badge tone={onTrack ? "green" : "red"}>{onTrack ? "On track" : "Behind"}</Badge> : <Badge>No target set</Badge>}>
              <div className="flex items-end justify-between mb-2"><div className="text-2xl font-semibold">{inr(s, { compact: true })}</div><div className="text-sm text-ink-soft">of {inr(tg?.salesAmount ?? 0, { compact: true })} · {pct.toFixed(0)}%</div></div>
              <Progress value={pct} tone={onTrack ? "blue" : "red"} />
              <div className="grid grid-cols-2 gap-2 mt-3 text-sm">
                <div className="rounded-2xl bg-[#F4F5F7] p-2.5"><div className="text-[11px] text-ink-soft">Visits</div><b>{v}</b> / {tg?.visitTarget ?? 0}</div>
                <div className="rounded-2xl bg-[#F4F5F7] p-2.5"><div className="text-[11px] text-ink-soft">Needed per day</div><b>{inr(Math.max(0, ((tg?.salesAmount ?? 0) - s) / Math.max(1, Math.round((1 - elapsed) * 26))), { compact: true })}</b></div>
              </div>
              {isAdmin && (
                <form action={saveTarget} className="grid grid-cols-3 gap-2 mt-4 items-end">
                  <input type="hidden" name="userId" value={r.id} /><input type="hidden" name="month" value={month} />
                  <label><span className="label">Sales target ₹</span><input name="salesAmount" type="number" defaultValue={tg?.salesAmount ?? 0} className="input h-10" /></label>
                  <label><span className="label">Visit target</span><input name="visitTarget" type="number" defaultValue={tg?.visitTarget ?? 0} className="input h-10" /></label>
                  <button className="pill-dark h-10 justify-center">Save</button>
                </form>
              )}
            </Card>
          );
        })}
      </div>
    </>
  );
}
