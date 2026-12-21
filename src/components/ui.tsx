import Link from "next/link";
import clsx from "clsx";
import { ChevronRight, ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";

export function PageHeader({ title, crumbs, children }: { title: string; crumbs?: string[]; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
      <div>
        <h1 className="text-[28px] leading-tight font-semibold tracking-tight">{title}</h1>
        {crumbs && (
          <div className="flex items-center gap-1 text-xs text-ink-mute mt-1">
            {crumbs.map((c, i) => (
              <span key={i} className="flex items-center gap-1">
                {i > 0 && <ChevronRight size={12} />} {c}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export function Card({ className, children, title, action, href }: { className?: string; children: ReactNode; title?: ReactNode; action?: ReactNode; href?: string }) {
  return (
    <div className={clsx("card", className)}>
      {(title || action || href) && (
        <div className="flex items-center justify-between gap-3 mb-4">
          <h3 className="text-[17px] font-medium">{title}</h3>
          <div className="flex items-center gap-2">
            {action}
            {href && (
              <Link href={href} className="icon-btn h-9 w-9" aria-label="Open">
                <ArrowUpRight size={16} />
              </Link>
            )}
          </div>
        </div>
      )}
      {children}
    </div>
  );
}

const tones: Record<string, string> = {
  blue: "bg-brand-soft text-brand",
  green: "bg-[#E4F7EC] text-[#178A4C]",
  amber: "bg-[#FFF3DC] text-[#A86A00]",
  red: "bg-[#FDE8E8] text-[#C42B2B]",
  gray: "bg-[#EEF0F2] text-ink-soft",
  dark: "bg-ink text-white",
  violet: "bg-[#EFE9FF] text-[#6B3FD8]",
};
export function Badge({ tone = "gray", children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return <span className={clsx("badge", tones[tone])}>{children}</span>;
}

export const statusTone: Record<string, keyof typeof tones> = {
  NEW: "blue", CONTACTED: "violet", QUALIFIED: "amber", PROPOSAL: "amber", WON: "green", LOST: "red",
  DRAFT: "gray", CONFIRMED: "blue", DELIVERED: "green", CANCELLED: "red",
  UNPAID: "amber", PARTIAL: "violet", PAID: "green", OVERDUE: "red",
  ORDER: "green", NO_ORDER: "gray", COLLECTION: "blue", SHOP_CLOSED: "amber",
  OPEN: "blue", DONE: "green", SENT: "green", LOGGED: "gray", FAILED: "red", QUEUED: "amber",
  HIGH: "red", NORMAL: "gray", ADMIN: "dark", MANAGER: "violet", REP: "blue", DELIVERY: "amber", FREE: "green",
};
export function StatusBadge({ s }: { s: string | null | undefined }) {
  if (!s) return <span className="text-ink-mute">—</span>;
  const label = ({ REP: "Field sales", DELIVERY: "Delivery" } as Record<string, string>)[s] ?? s.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
  return <Badge tone={statusTone[s] ?? "gray"}>{label}</Badge>;
}

export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "up" | "down" }) {
  return (
    <div className="card">
      <div className="text-sm text-ink-soft">{label}</div>
      <div className="text-[28px] font-semibold tracking-tight mt-2">{value}</div>
      {sub && <div className={clsx("text-xs mt-1", tone === "up" ? "text-[#178A4C]" : tone === "down" ? "text-[#C42B2B]" : "text-ink-mute")}>{sub}</div>}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="text-center py-14">
      <div className="mx-auto mb-3 h-12 w-12 rounded-full bg-brand-soft" />
      <div className="font-medium">{title}</div>
      {children && <div className="text-sm text-ink-soft mt-1">{children}</div>}
    </div>
  );
}

export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={clsx("block", className)}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

export function Tabs({ items, active }: { items: { href: string; label: string; count?: number }[]; active: string }) {
  return (
    <div className="flex flex-wrap gap-2 mb-4">
      {items.map((i) => (
        <Link key={i.href} href={i.href} className={i.label === active ? "pill-dark h-9" : "pill-ghost h-9"}>
          {i.label}
          {i.count != null && <span className={clsx("text-xs rounded-full px-1.5", i.label === active ? "bg-white/20" : "bg-[#EEF0F2]")}>{i.count}</span>}
        </Link>
      ))}
    </div>
  );
}

export function Avatar({ name, size = 36, dark }: { name: string; size?: number; dark?: boolean }) {
  const ini = name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span className={clsx("inline-flex items-center justify-center rounded-full font-semibold shrink-0", dark ? "bg-ink text-white" : "bg-brand-soft text-brand")} style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {ini}
    </span>
  );
}

export function SearchBox({ placeholder = "Search…", defaultValue, name = "q" }: { placeholder?: string; defaultValue?: string; name?: string }) {
  return <input name={name} defaultValue={defaultValue} placeholder={placeholder} className="input h-10 w-64 rounded-full" />;
}

export function Progress({ value, tone = "blue" }: { value: number; tone?: "blue" | "dark" | "green" | "red" }) {
  const c = { blue: "bg-brand", dark: "bg-ink", green: "bg-[#22A35A]", red: "bg-[#E04848]" }[tone];
  return (
    <div className="h-2 rounded-full bg-[#EEF0F2] overflow-hidden">
      <div className={clsx("h-full rounded-full", c)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}
