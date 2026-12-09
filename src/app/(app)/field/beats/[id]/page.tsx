import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { ArrowUp, ArrowDown, X, Sparkles, Trash2 } from "lucide-react";
import { db, t } from "@/db";
import { requireFeature } from "@/lib/auth";
import { routeKm } from "@/lib/geo";
import { hasFeature, type PlanId } from "@/lib/plans";
import { Card, PageHeader } from "@/components/ui";
import { ClientMap } from "@/components/ClientMap";
import { BeatForm } from "../BeatForm";
import { addStop, removeStop, moveStop, optimiseBeat, updateBeat, deleteBeat } from "../actions";

export default async function BeatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { company } = await requireFeature("beats");
  const beat = await db.query.beats.findFirst({ where: and(eq(t.beats.id, id), eq(t.beats.companyId, company.id)), with: { rep: true, stops: { with: { customer: true }, orderBy: [t.beatStops.sequence] } } });
  if (!beat) notFound();
  const reps = await db.query.users.findMany({ where: and(eq(t.users.companyId, company.id), eq(t.users.role, "REP")) });
  const customers = await db.query.customers.findMany({ where: eq(t.customers.companyId, company.id), orderBy: [asc(t.customers.city), asc(t.customers.name)], columns: { id: true, name: true, city: true } });
  const inBeat = new Set(beat.stops.map((s) => s.customerId));
  const geo = beat.stops.filter((s) => s.customer.lat != null);
  const km = routeKm(beat.stops.map((s) => s.customer));
  const canAI = hasFeature(company.plan as PlanId, "ai");
  return (
    <>
      <PageHeader title={beat.name} crumbs={["Field", "Beats", beat.rep?.name ?? ""]}>
        {canAI ? <form action={optimiseBeat.bind(null, id)}><button className="pill-primary"><Sparkles size={15} /> Optimise route</button></form> : <span className="pill-soft">Route optimisation: Pro Max</span>}
        <form action={deleteBeat.bind(null, id)}><button className="icon-btn"><Trash2 size={15} /></button></form>
      </PageHeader>
      <Card className="mb-4"><BeatForm action={updateBeat.bind(null, id)} b={beat} reps={reps} submit="Save" /></Card>
      <div className="grid xl:grid-cols-2 gap-4">
        <Card title={`${beat.stops.length} shops · ${km.toFixed(1)} km route`}>
          <form action={addStop.bind(null, id)} className="flex gap-2 mb-4">
            <select name="customerId" className="input"><option value="">Add a shop to this beat…</option>{customers.filter((c) => !inBeat.has(c.id)).map((c) => <option key={c.id} value={c.id}>{c.city} · {c.name}</option>)}</select>
            <button className="pill-dark">Add</button>
          </form>
          <ol className="space-y-2">
            {beat.stops.map((s, i) => (
              <li key={s.id} className="flex items-center gap-3 rounded-2xl bg-[#F6F7F8] px-3 py-2.5">
                <span className="h-7 w-7 rounded-full bg-ink text-white text-xs flex items-center justify-center font-semibold">{i + 1}</span>
                <div className="flex-1 min-w-0"><div className="text-sm font-medium truncate">{s.customer.name}</div><div className="text-[11px] text-ink-mute">{s.customer.city}{s.customer.lat == null && " · no GPS pin"}</div></div>
                <form action={moveStop.bind(null, id, s.id, -1)}><button className="icon-btn h-8 w-8"><ArrowUp size={14} /></button></form>
                <form action={moveStop.bind(null, id, s.id, 1)}><button className="icon-btn h-8 w-8"><ArrowDown size={14} /></button></form>
                <form action={removeStop.bind(null, id, s.id)}><button className="icon-btn h-8 w-8"><X size={14} /></button></form>
              </li>
            ))}
          </ol>
        </Card>
        <Card title="Route map">
          <ClientMap height={460} markers={geo.map((s, i) => ({ lat: s.customer.lat!, lng: s.customer.lng!, label: `${i + 1}. ${s.customer.name}`, text: String(i + 1), color: "#111318" }))} line={geo.map((s) => [s.customer.lat!, s.customer.lng!] as [number, number])} />
        </Card>
      </div>
    </>
  );
}
