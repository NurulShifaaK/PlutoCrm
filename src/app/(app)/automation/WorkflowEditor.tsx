"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Zap, Filter, Play } from "lucide-react";
import type { WfAction, WfCondition } from "@/db/schema";
import { saveWorkflow } from "./actions";

type Trig = Record<string, { label: string; fields: string[]; vars: string[] }>;
const OPS = [["eq", "is"], ["neq", "is not"], ["gt", "more than"], ["lt", "less than"], ["contains", "contains"]] as const;
const WHO = [["customer", "Customer"], ["rep", "Salesman"], ["manager", "Manager"]] as const;

export function WorkflowEditor({ id, initial, triggers, aiCalls }: { id: string | null; initial: { name: string; trigger: string; conditions: WfCondition[]; actions: WfAction[]; active: boolean }; triggers: Trig; aiCalls: boolean }) {
  const r = useRouter();
  const [w, setW] = useState(initial);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const trig = triggers[w.trigger];
  const setC = (i: number, p: Partial<WfCondition>) => setW({ ...w, conditions: w.conditions.map((c, k) => (k === i ? { ...c, ...p } : c)) });
  const setA = (i: number, p: Partial<WfAction>) => setW({ ...w, actions: w.actions.map((a, k) => (k === i ? ({ ...a, ...p } as WfAction) : a)) });
  const save = () => start(async () => { const res = await saveWorkflow(id, w); if (res.ok) r.push("/automation"); else setErr(res.error); });

  return (
    <div className="grid xl:grid-cols-[1fr_320px] gap-4">
      <div className="space-y-3">
        <div className="card"><span className="label">Workflow name</span><input value={w.name} onChange={(e) => setW({ ...w, name: e.target.value })} className="input" placeholder="e.g. Remind shops about overdue payments" /></div>
        <div className="card">
          <div className="flex items-center gap-2 mb-3"><span className="h-8 w-8 rounded-full bg-brand text-white flex items-center justify-center"><Zap size={15} /></span><b>WHEN</b><span className="text-sm text-ink-soft">this happens</span></div>
          <select value={w.trigger} onChange={(e) => setW({ ...w, trigger: e.target.value, conditions: [] })} className="input">{Object.entries(triggers).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 mb-3"><span className="h-8 w-8 rounded-full bg-[#7C4DFF] text-white flex items-center justify-center"><Filter size={15} /></span><b>IF</b><span className="text-sm text-ink-soft">(optional) all of these are true</span></div>
          {w.conditions.map((c, i) => (
            <div key={i} className="grid grid-cols-[1fr_140px_1fr_40px] gap-2 mb-2">
              <select value={c.field} onChange={(e) => setC(i, { field: e.target.value })} className="input h-10">{trig?.fields.map((f) => <option key={f}>{f}</option>)}</select>
              <select value={c.op} onChange={(e) => setC(i, { op: e.target.value as WfCondition["op"] })} className="input h-10">{OPS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              <input value={c.value} onChange={(e) => setC(i, { value: e.target.value })} className="input h-10" placeholder="value" />
              <button onClick={() => setW({ ...w, conditions: w.conditions.filter((_, k) => k !== i) })} className="icon-btn h-10 w-10"><Trash2 size={14} /></button>
            </div>
          ))}
          <button onClick={() => setW({ ...w, conditions: [...w.conditions, { field: trig?.fields[0] ?? "", op: "gt", value: "" }] })} className="pill-ghost h-9"><Plus size={14} /> Add condition</button>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 mb-3"><span className="h-8 w-8 rounded-full bg-ink text-white flex items-center justify-center"><Play size={14} /></span><b>THEN</b><span className="text-sm text-ink-soft">do these steps</span></div>
          <div className="space-y-3">
            {w.actions.map((a, i) => (
              <div key={i} className="rounded-2xl bg-[#F6F7F8] p-3 space-y-2">
                <div className="flex gap-2">
                  <select value={a.type} onChange={(e) => {
                    const ty = e.target.value as WfAction["type"];
                    const fresh: Record<string, WfAction> = {
                      SEND_WHATSAPP: { type: "SEND_WHATSAPP", to: "customer", template: "" }, AI_CALL: { type: "AI_CALL", to: "customer", script: "" },
                      CREATE_TASK: { type: "CREATE_TASK", title: "", assignTo: "owner", dueInDays: 1 }, SET_LEAD_STATUS: { type: "SET_LEAD_STATUS", status: "CONTACTED" },
                    };
                    setW({ ...w, actions: w.actions.map((x, k) => (k === i ? fresh[ty] : x)) });
                  }} className="input h-10">
                    <option value="SEND_WHATSAPP">Send WhatsApp message</option>
                    <option value="AI_CALL" disabled={!aiCalls}>AI voice call {aiCalls ? "" : "(Pro Max)"}</option>
                    <option value="CREATE_TASK">Create a task</option>
                    <option value="SET_LEAD_STATUS">Change lead stage</option>
                  </select>
                  {(a.type === "SEND_WHATSAPP" || a.type === "AI_CALL") && <select value={a.to} onChange={(e) => setA(i, { to: e.target.value as "customer" })} className="input h-10 w-40">{WHO.map(([v, l]) => <option key={v} value={v}>to {l}</option>)}</select>}
                  {a.type === "CREATE_TASK" && <select value={a.assignTo} onChange={(e) => setA(i, { assignTo: e.target.value as "owner" })} className="input h-10 w-44"><option value="owner">for account owner</option><option value="manager">for manager</option></select>}
                  <button onClick={() => setW({ ...w, actions: w.actions.filter((_, k) => k !== i) })} className="icon-btn h-10 w-10 shrink-0"><Trash2 size={14} /></button>
                </div>
                {a.type === "SEND_WHATSAPP" && <textarea value={a.template} onChange={(e) => setA(i, { template: e.target.value })} rows={3} className="textarea" placeholder="Hi {{customer.name}}, …" />}
                {a.type === "AI_CALL" && <textarea value={a.script} onChange={(e) => setA(i, { script: e.target.value })} rows={3} className="textarea" placeholder="What the AI should say…" />}
                {a.type === "CREATE_TASK" && <div className="grid grid-cols-[1fr_140px] gap-2"><input value={a.title} onChange={(e) => setA(i, { title: e.target.value })} className="input h-10" placeholder="Task title" /><input type="number" value={a.dueInDays} onChange={(e) => setA(i, { dueInDays: Number(e.target.value) })} className="input h-10" title="Due in days" /></div>}
                {a.type === "SET_LEAD_STATUS" && <select value={a.status} onChange={(e) => setA(i, { status: e.target.value })} className="input h-10">{["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "WON", "LOST"].map((s) => <option key={s}>{s}</option>)}</select>}
              </div>
            ))}
          </div>
          <button onClick={() => setW({ ...w, actions: [...w.actions, { type: "SEND_WHATSAPP", to: "customer", template: "" }] })} className="pill-ghost h-9 mt-3"><Plus size={14} /> Add step</button>
        </div>
      </div>
      <div className="space-y-3">
        <div className="card">
          <label className="flex items-center gap-2 text-sm mb-4"><input type="checkbox" checked={w.active} onChange={(e) => setW({ ...w, active: e.target.checked })} className="h-4 w-4 accent-[#1E6BFF]" /> Active</label>
          {err && <div className="text-sm text-[#C42B2B] mb-2">{err}</div>}
          <button onClick={save} disabled={pending} className="pill-primary w-full justify-center">{pending ? "Saving…" : "Save workflow"}</button>
        </div>
        <div className="card">
          <div className="text-sm font-medium mb-2">Variables you can use</div>
          <div className="flex flex-wrap gap-1.5">{trig?.vars.map((v) => <code key={v} className="text-[11px] rounded-full bg-brand-soft text-brand px-2 py-0.5">{`{{${v}}}`}</code>)}</div>
          <p className="text-[11px] text-ink-mute mt-3">WhatsApp messages only go to customers who gave consent. When going live, business-started WhatsApp messages need Meta-approved templates.</p>
        </div>
      </div>
    </div>
  );
}
