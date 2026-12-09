import Link from "next/link";
import { eq } from "drizzle-orm";
import { Plus } from "lucide-react";
import { db, t } from "@/db";
import { requireFeature } from "@/lib/auth";
import { DAYS, dowIST } from "@/lib/format";
import { routeKm } from "@/lib/geo";
import { Card, PageHeader, Avatar, Badge } from "@/components/ui";

export default async function Beats() {
  const { company } = await requireFeature("beats");
  const beats = await db.query.beats.findMany({ where: eq(t.beats.companyId, company.id), with: { rep: true, stops: { with: { customer: true }, orderBy: [t.beatStops.sequence] } } });
  const reps = await db.query.users.findMany({ where: eq(t.users.companyId, company.id) });
  const today = dowIST();
  const byRep = new Map<string, typeof beats>();
  for (const b of beats) byRep.set(b.repId ?? "none", [...(byRep.get(b.repId ?? "none") ?? []), b]);
  return (
    <>
      <PageHeader title="Beats & Routes" crumbs={["Field", "Beats"]}><Link href="/field/beats/new" className="pill-primary"><Plus size={16} /> New beat</Link></PageHeader>
      <div className="space-y-4">
        {[...byRep.entries()].map(([repId, list]) => {
          const rep = reps.find((r) => r.id === repId);
          return (
            <Card key={repId} title={<span className="flex items-center gap-2">{rep && <Avatar name={rep.name} size={30} />}{rep?.name ?? "Unassigned"}</span>}>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
                {list.sort((a, b) => a.dayOfWeek - b.dayOfWeek).map((b) => (
                  <Link key={b.id} href={`/field/beats/${b.id}`} className={`rounded-2xl p-3.5 transition hover:shadow-md ${b.dayOfWeek === today ? "bg-ink text-white" : "bg-[#F4F5F7]"}`}>
                    <div className="flex items-center justify-between"><span className="text-xs opacity-70">{DAYS[b.dayOfWeek]}</span>{b.dayOfWeek === today && <Badge tone="blue">Today</Badge>}</div>
                    <div className="font-medium mt-1">{b.name}</div>
                    <div className="text-xs opacity-70 mt-2">{b.stops.length} shops · {routeKm(b.stops.map((s) => s.customer)).toFixed(1)} km</div>
                  </Link>
                ))}
              </div>
            </Card>
          );
        })}
        {!beats.length && <Card><div className="text-center text-sm text-ink-mute py-8">No beats yet. Create one and add shops to it.</div></Card>}
      </div>
    </>
  );
}
