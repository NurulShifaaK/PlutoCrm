import { AlertTriangle, Lock, Clock } from "lucide-react";
import type { Access } from "@/lib/subscription";

const d = (x: Date | null) => (x ? new Date(x).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) : "");

/** Reminder shown inside a business's CRM: 10 days before expiry, and during the read-only week. */
export function PlanBanner({ access, compact = false }: { access: Access; compact?: boolean }) {
  if (access.status === "EXPIRING") {
    const left = access.daysLeft ?? 0;
    return (
      <div className={`rounded-2xl bg-[#FFF6E5] text-[#8A5300] px-4 py-2.5 text-sm flex items-start gap-2.5 ${compact ? "mx-4 mt-3" : "mx-6 mt-4"}`}>
        <Clock size={17} className="mt-0.5 shrink-0" />
        <span>Your Pluto plan ends on <b>{d(access.validUntil)}</b> ({left <= 0 ? "today" : `${left} day${left === 1 ? "" : "s"} left`}). Please contact Pluto to renew so your team isn’t interrupted.</span>
      </div>
    );
  }
  if (access.status === "READ_ONLY") {
    return (
      <div className={`rounded-2xl bg-[#FDE8E8] text-[#A11D1D] px-4 py-2.5 text-sm flex items-start gap-2.5 ${compact ? "mx-4 mt-3" : "mx-6 mt-4"}`}>
        <Lock size={17} className="mt-0.5 shrink-0" />
        <span>Your Pluto plan expired on <b>{d(access.validUntil)}</b>. The CRM is <b>read-only</b> – you can view and export data, but not add or change anything. All logins will be <b>blocked on {d(access.blockOn)}</b>. Contact Pluto to renew.</span>
      </div>
    );
  }
  return null;
}

export function ReadOnlyNote() {
  return <div className="flex items-center gap-2 text-sm text-[#A11D1D]"><AlertTriangle size={15} /> Read-only: plan expired</div>;
}
