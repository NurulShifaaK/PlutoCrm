import type { AccessStatus } from "@/lib/subscription";
import { STATUS_LABEL } from "@/lib/subscription";
const tone: Record<AccessStatus, string> = {
  LIFETIME: "bg-[#EEF4FF] text-brand", ACTIVE: "bg-[#E4F7EC] text-[#178A4C]", EXPIRING: "bg-[#FFF6E5] text-[#8A5300]",
  READ_ONLY: "bg-[#FDE8E8] text-[#A11D1D]", BLOCKED: "bg-ink text-white", SUSPENDED: "bg-[#E9EBEF] text-ink-soft",
};
export function AccessBadge({ s }: { s: AccessStatus }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 h-6 text-[11px] font-semibold whitespace-nowrap ${tone[s]}`}>{STATUS_LABEL[s]}</span>;
}
