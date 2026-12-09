import clsx from "clsx";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";

const fmtK = (v: number) => (v >= 1e5 ? `${(v / 1e5).toFixed(1)}L` : v >= 1e3 ? `${(v / 1e3).toFixed(1)}K` : String(Math.round(v)));

/** Striped rounded bars with a value chip on top (reference: "Income Sources"). */
export function StripedBars({ data, height = 190 }: { data: { label: string; value: number; style?: "dark" | "navy" | "blue" | "sky"; up?: boolean }[]; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const styles = ["dark", "navy", "blue", "sky"] as const;
  return (
    <div className="flex items-end gap-3" style={{ height }}>
      {data.map((d, i) => {
        const h = Math.max(14, (d.value / max) * (height - 34));
        const st = d.style ?? styles[i % 4];
        return (
          <div key={d.label} className="flex-1 flex flex-col items-center justify-end h-full min-w-0">
            <div className={clsx("relative w-full rounded-[18px]", `stripe-${st}`)} style={{ height: h }}>
              <span className={clsx("absolute left-1/2 -translate-x-1/2 top-2 inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-ink shadow-sm whitespace-nowrap")}>
                {d.up === false ? <ArrowDownRight size={11} /> : <ArrowUpRight size={11} />}
                {fmtK(d.value)}
              </span>
            </div>
            <div className="text-[11px] text-ink-mute mt-1.5 truncate w-full text-center">{d.label}</div>
          </div>
        );
      })}
    </div>
  );
}

/** Segmented semicircle gauge (reference: "Financial Balance"). */
export function Gauge({ value, label, sub }: { value: number; label?: string; sub?: string }) {
  const n = 26;
  const filled = Math.round((Math.max(0, Math.min(100, value)) / 100) * n);
  const cx = 110, cy = 105, r1 = 62, r2 = 96;
  return (
    <div className="relative mx-auto" style={{ width: 220, height: 120 }}>
      <svg width={220} height={120} viewBox="0 0 220 120">
        {Array.from({ length: n }).map((_, i) => {
          const a = Math.PI - (i + 0.5) * (Math.PI / n);
          const w = (Math.PI / n) * 0.32;
          const p = (ang: number, r: number) => `${cx + r * Math.cos(ang)},${cy - r * Math.sin(ang)}`;
          const on = i < filled;
          const shade = on ? `hsl(${220 - i * 1.2}, 95%, ${50 + i * 0.6}%)` : "#E6E8EC";
          return <polygon key={i} points={`${p(a - w, r1)} ${p(a - w, r2)} ${p(a + w, r2)} ${p(a + w, r1)}`} fill={shade} />;
        })}
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">
        <div className="text-[26px] font-semibold leading-none">{Math.round(value)}%</div>
        {label && <div className="text-[11px] text-ink-mute mt-1">{label}</div>}
      </div>
      {sub && <div className="sr-only">{sub}</div>}
    </div>
  );
}

/** Circle heat grid (reference: "Expense Breakdown"). level 0..4 */
export function HeatGrid({ rows, cols }: { rows: { label: string; cells: number[] }[]; cols: string[] }) {
  const cls = ["bg-[#ECEDEF]", "stripe-sky", "bg-brand", "stripe-navy", "stripe-dark"];
  return (
    <div>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-2 mb-2">
          <div className="w-24 shrink-0 text-xs text-ink-mute truncate">{r.label}</div>
          <div className="grid flex-1 gap-1.5" style={{ gridTemplateColumns: `repeat(${cols.length}, minmax(0,1fr))` }}>
            {r.cells.map((lv, i) => (
              <div key={i} className={clsx("aspect-square rounded-full", cls[lv])} title={`${r.label} · ${cols[i]}`} />
            ))}
          </div>
        </div>
      ))}
      <div className="flex items-center gap-2 mt-1">
        <div className="w-24 shrink-0" />
        <div className="grid flex-1 gap-1.5" style={{ gridTemplateColumns: `repeat(${cols.length}, minmax(0,1fr))` }}>
          {cols.map((c, i) => <div key={i} className="text-center text-[11px] text-ink-mute">{c}</div>)}
        </div>
      </div>
    </div>
  );
}

/** Smooth area line chart */
export function AreaChart({ data, height = 180 }: { data: { label: string; value: number }[]; height?: number }) {
  const w = 600, h = height, pad = 24;
  const max = Math.max(1, ...data.map((d) => d.value)) * 1.1;
  const pts = data.map((d, i) => [pad + (i * (w - pad * 2)) / Math.max(1, data.length - 1), h - pad - (d.value / max) * (h - pad * 2)] as const);
  const path = pts.map((p, i) => {
    if (i === 0) return `M${p[0]},${p[1]}`;
    const [px, py] = pts[i - 1];
    const cx = (px + p[0]) / 2;
    return `C${cx},${py} ${cx},${p[1]} ${p[0]},${p[1]}`;
  }).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" style={{ height }}>
      <defs>
        <linearGradient id="ga" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#1E6BFF" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#1E6BFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((f) => <line key={f} x1={pad} x2={w - pad} y1={pad + f * (h - pad * 2)} y2={pad + f * (h - pad * 2)} stroke="#EEF0F2" />)}
      {pts.length > 1 && <path d={`${path} L${pts[pts.length - 1][0]},${h - pad} L${pts[0][0]},${h - pad} Z`} fill="url(#ga)" />}
      <path d={path} fill="none" stroke="#1E6BFF" strokeWidth={3} strokeLinecap="round" />
      {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={i === pts.length - 1 ? 5 : 0} fill="#1E6BFF" stroke="#fff" strokeWidth={2} />)}
      {data.map((d, i) => <text key={i} x={pts[i][0]} y={h - 4} textAnchor="middle" fontSize="11" fill="#9AA0AB">{d.label}</text>)}
    </svg>
  );
}

/** Horizontal bar list */
export function BarList({ items, format = (v: number) => String(v) }: { items: { label: string; value: number; sub?: string }[]; format?: (v: number) => string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="space-y-3">
      {items.map((i, k) => (
        <div key={i.label}>
          <div className="flex justify-between text-sm mb-1"><span className="truncate">{i.label}</span><span className="font-medium">{format(i.value)}</span></div>
          <div className="h-2.5 rounded-full bg-[#EEF0F2] overflow-hidden">
            <div className={clsx("h-full rounded-full", k === 0 ? "bg-brand" : k === 1 ? "bg-brand-navy" : "bg-[#9DBEFF]")} style={{ width: `${(i.value / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
