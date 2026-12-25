"use client";
import { useState } from "react";
import { computeValidUntil, PERIODS, READ_ONLY_DAYS, REMIND_DAYS, type Period } from "@/lib/subscription";

const ymd = (d: Date) => new Date(d.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
const nice = (d: Date | null) => (d ? d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) : "");

/** Licence period picker: Monthly / Yearly / Lifetime / Custom end date, with a live preview of the end date. */
export function PeriodFields({ defaultPeriod = "YEARLY", defaultFrom, defaultUntil, showFrom = true }: { defaultPeriod?: string; defaultFrom?: string; defaultUntil?: string; showFrom?: boolean }) {
  const [per, setPer] = useState<Period>((defaultPeriod in PERIODS ? defaultPeriod : "YEARLY") as Period);
  const [from, setFrom] = useState(defaultFrom ?? ymd(new Date()));
  const [until, setUntil] = useState(defaultUntil ?? "");
  const end = computeValidUntil(per, new Date(`${from}T00:00:00+05:30`), until ? new Date(`${until}T00:00:00+05:30`) : null);
  return (
    <div className="grid md:grid-cols-3 gap-3">
      <label className="block"><span className="label">Licence period</span>
        <select name="period" value={per} onChange={(e) => setPer(e.target.value as Period)} className="input">
          {Object.entries(PERIODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      {showFrom && per !== "LIFETIME" && <label className="block"><span className="label">Starts on</span><input type="date" name="validFrom" value={from} onChange={(e) => setFrom(e.target.value)} className="input" /></label>}
      {per === "CUSTOM" && <label className="block"><span className="label">Ends on</span><input type="date" name="validUntil" required value={until} onChange={(e) => setUntil(e.target.value)} className="input" /></label>}
      <div className="md:col-span-3 rounded-2xl bg-[#EEF4FF] text-[13px] text-ink px-4 py-2.5">
        {per === "LIFETIME" ? <>Never expires – free forever. Logins are never stopped automatically.</> : end ? <>Valid till <b>{nice(end)}</b>. Reminders start {REMIND_DAYS} days before. After that date the CRM is read-only for {READ_ONLY_DAYS} days, then all logins stop.</> : <>Choose the end date.</>}
      </div>
    </div>
  );
}
