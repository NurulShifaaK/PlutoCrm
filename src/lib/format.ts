export function inr(n: number | null | undefined, opts: { compact?: boolean } = {}) {
  const v = Number(n ?? 0);
  if (opts.compact) {
    if (Math.abs(v) >= 1e7) return `₹${(v / 1e7).toFixed(2)}Cr`;
    if (Math.abs(v) >= 1e5) return `₹${(v / 1e5).toFixed(2)}L`;
    if (Math.abs(v) >= 1e3) return `₹${(v / 1e3).toFixed(1)}K`;
  }
  return "₹" + v.toLocaleString("en-IN", { maximumFractionDigits: 0 });
}
export function num(n: number | null | undefined) {
  return Number(n ?? 0).toLocaleString("en-IN");
}
export function fmtDate(d: Date | string | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}
export function fmtDateTime(d: Date | string | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
}
export function fmtTime(d: Date | string | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
}
/** Today's date in India as YYYY-MM-DD */
export function todayIST(d = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
}
export function monthIST(d = new Date()) {
  return todayIST(d).slice(0, 7);
}
/** Day of week in India, 0 = Sunday */
export function dowIST(d = new Date()) {
  const s = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", weekday: "short" }).format(d);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(s);
}
/** Start of today in IST as a Date */
export function startOfTodayIST() {
  return new Date(`${todayIST()}T00:00:00+05:30`);
}
export function startOfMonthIST(month = monthIST()) {
  return new Date(`${month}-01T00:00:00+05:30`);
}
export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export function initials(name: string) {
  return name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
}
