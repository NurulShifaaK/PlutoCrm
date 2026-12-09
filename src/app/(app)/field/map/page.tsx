import { and, desc, eq, gte } from "drizzle-orm";
import { db, t } from "@/db";
import { requireFeature } from "@/lib/auth";
import { fmtTime, startOfTodayIST } from "@/lib/format";
import { Card, PageHeader, Avatar } from "@/components/ui";
import { ClientMap } from "@/components/ClientMap";
import { AutoRefresh } from "@/components/AutoRefresh";

const COLORS = ["#1E6BFF", "#111318", "#0F2C7A", "#7C4DFF", "#13A35A", "#E0861A", "#D63384"];

export default async function LiveMap() {
  const { company } = await requireFeature("liveMap");
  const today = startOfTodayIST();
  const reps = await db.query.users.findMany({ where: and(eq(t.users.companyId, company.id), eq(t.users.role, "REP"), eq(t.users.active, true)) });
  const visits = await db.query.visits.findMany({ where: and(eq(t.visits.companyId, company.id), gte(t.visits.checkInAt, today)), with: { customer: true }, orderBy: [desc(t.visits.checkInAt)] });
  const markers = [
    ...visits.filter((v) => v.lat != null).map((v) => {
      const ri = reps.findIndex((r) => r.id === v.repId);
      return { lat: v.lat!, lng: v.lng!, label: `${v.customer.name}<br/>${reps[ri]?.name ?? ""} · ${fmtTime(v.checkInAt)}${v.flagged ? "<br/><b style='color:#c42b2b'>Flagged</b>" : ""}`, color: v.flagged ? "#E04848" : COLORS[ri % COLORS.length] + "99" };
    }),
    ...reps.filter((r) => r.lastLat != null && r.lastSeenAt && r.lastSeenAt >= today).map((r) => {
      const ri = reps.findIndex((x) => x.id === r.id);
      return { lat: r.lastLat!, lng: r.lastLng!, label: `<b>${r.name}</b><br/>Last seen ${fmtTime(r.lastSeenAt)}`, color: COLORS[ri % COLORS.length], big: true, text: r.name.split(" ").map((p) => p[0]).join("").slice(0, 2) };
    }),
  ];
  return (
    <>
      <AutoRefresh seconds={60} />
      <PageHeader title="Live Map" crumbs={["Field", "Live Map"]}><span className="pill-soft">Refreshes every minute</span></PageHeader>
      <div className="grid xl:grid-cols-[1fr_320px] gap-4">
        <Card><ClientMap markers={markers} height={620} /></Card>
        <Card title="Team">
          <div className="space-y-3">
            {reps.map((r, i) => {
              const n = visits.filter((v) => v.repId === r.id).length;
              const live = r.lastSeenAt && r.lastSeenAt >= today;
              return (
                <div key={r.id} className="flex items-center gap-3">
                  <span className="h-3 w-3 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                  <Avatar name={r.name} size={32} />
                  <div className="flex-1"><div className="text-sm font-medium">{r.name}</div><div className="text-[11px] text-ink-mute">{live ? `Seen ${fmtTime(r.lastSeenAt)} · ${n} visits` : "Not active today"}</div></div>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-ink-mute mt-5">Big dots = salesman’s last location. Small dots = today’s visits. Red = flagged visit.</p>
        </Card>
      </div>
    </>
  );
}
