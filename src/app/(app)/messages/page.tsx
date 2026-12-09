import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { fmtDateTime, startOfMonthIST, num } from "@/lib/format";
import { hasFeature, type PlanId } from "@/lib/plans";
import { Card, PageHeader, StatusBadge, Tabs, Progress } from "@/components/ui";
import { broadcast } from "./actions";

export default async function Messages({ searchParams }: { searchParams: Promise<{ channel?: string }> }) {
  const { company } = await requireUser();
  const { channel } = await searchParams;
  const list = await db.query.messages.findMany({ where: and(eq(t.messages.companyId, company.id), channel ? eq(t.messages.channel, channel as never) : undefined), orderBy: [desc(t.messages.createdAt)], limit: 150 });
  const [u] = await db.select({ wa: sql<number>`count(*) filter (where ${t.messages.channel} = 'WHATSAPP')::int`, calls: sql<number>`count(*) filter (where ${t.messages.channel} = 'AI_CALL')::int` })
    .from(t.messages).where(and(eq(t.messages.companyId, company.id), gte(t.messages.createdAt, startOfMonthIST())));
  const cities = await db.selectDistinct({ city: t.customers.city }).from(t.customers).where(eq(t.customers.companyId, company.id));
  const live = !!process.env.WHATSAPP_TOKEN;
  const ai = hasFeature(company.plan as PlanId, "aiCalls");
  return (
    <>
      <PageHeader title="WhatsApp & AI Calls" crumbs={["Automation", "Messages"]}><span className={live ? "pill-primary" : "pill-soft"}>{live ? "WhatsApp API connected" : "Test mode – messages are logged, not sent"}</span></PageHeader>
      <div className="grid xl:grid-cols-3 gap-4 mb-4">
        <div className="card"><div className="text-sm text-ink-soft">WhatsApp this month</div><div className="text-2xl font-semibold mt-1">{num(u.wa)} <span className="text-sm text-ink-mute font-normal">/ {num(company.whatsappAllowance)}</span></div><div className="mt-3"><Progress value={(u.wa / company.whatsappAllowance) * 100} /></div><div className="text-[11px] text-ink-mute mt-2">Approx. Meta cost: ₹0.115 per utility message, ₹0.86 per marketing message (India).</div></div>
        <div className="card"><div className="text-sm text-ink-soft">AI calls this month</div><div className="text-2xl font-semibold mt-1">{num(u.calls)} <span className="text-sm text-ink-mute font-normal">/ {num(company.aiMinutesAllowance)} min</span></div><div className="mt-3"><Progress value={(u.calls / company.aiMinutesAllowance) * 100} tone="dark" /></div><div className="text-[11px] text-ink-mute mt-2">{ai ? "Connect a voice AI provider in .env (VOICE_AI_WEBHOOK_URL)." : "AI calls are part of Pro Max."}</div></div>
        <Card title="Broadcast">
          <form action={broadcast} className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <select name="channel" className="input h-10"><option value="WHATSAPP">WhatsApp</option>{ai && <option value="AI_CALL">AI call</option>}</select>
              <select name="city" className="input h-10"><option value="">All areas</option>{cities.filter((c) => c.city).map((c) => <option key={c.city!}>{c.city}</option>)}</select>
            </div>
            <select name="category" className="input h-10"><option value="MARKETING">Marketing (offers)</option><option value="UTILITY">Utility (updates)</option></select>
            <textarea name="body" rows={3} className="textarea" defaultValue="Hi {{customer.name}}, new Rose Milk 200ml is now available. Order through your salesman or reply to this message!" />
            <button className="pill-primary">Send to opted-in customers</button>
          </form>
        </Card>
      </div>
      <Tabs active={channel ?? "All"} items={[{ href: "/messages", label: "All" }, { href: "/messages?channel=WHATSAPP", label: "WHATSAPP" }, { href: "/messages?channel=AI_CALL", label: "AI_CALL" }]} />
      <Card>
        <div className="overflow-x-auto -mx-5 -my-2"><table className="tbl">
          <thead><tr><th>When</th><th>Channel</th><th>To</th><th>Message</th><th>Status</th></tr></thead>
          <tbody>{list.map((m) => <tr key={m.id}><td className="whitespace-nowrap">{fmtDateTime(m.createdAt)}</td><td>{m.channel === "AI_CALL" ? "📞 AI call" : "💬 WhatsApp"}<div className="text-[10px] text-ink-mute">{m.category}</div></td><td>{m.toName}<div className="text-[11px] text-ink-mute">+{m.to}</div></td><td className="max-w-md text-xs">{m.body}{m.error && <div className="text-[#C42B2B] mt-1">{m.error}</div>}</td><td><StatusBadge s={m.status} /></td></tr>)}</tbody>
        </table></div>
      </Card>
    </>
  );
}
