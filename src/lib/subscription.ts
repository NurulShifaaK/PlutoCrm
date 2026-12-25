/** Licence period rules – shared by server and client (no server-only imports). */

export const PERIODS = {
  MONTHLY: "Monthly",
  YEARLY: "Yearly",
  LIFETIME: "Lifetime (free forever)",
  CUSTOM: "Custom end date",
} as const;
export type Period = keyof typeof PERIODS;

export const REMIND_DAYS = 10; // show reminders this many days before expiry
export const READ_ONLY_DAYS = 7; // after expiry: read-only for 7 days, then blocked

const DAY = 86_400_000;

/** End of the given day in India time (expiry happens at midnight IST after the last valid day). */
export function endOfDayIST(d: Date) {
  const ist = new Date(d.getTime() + 5.5 * 3600_000);
  ist.setUTCHours(23, 59, 59, 999);
  return new Date(ist.getTime() - 5.5 * 3600_000);
}

/** Last valid day for a period starting on `from`. Monthly: 1 Jan → 31 Jan. Yearly: 1 Jan 2027 → 31 Dec 2027. */
export function computeValidUntil(period: Period, from: Date, custom?: Date | null): Date | null {
  if (period === "LIFETIME") return null;
  if (period === "CUSTOM") return custom ? endOfDayIST(custom) : null;
  const ist = new Date(from.getTime() + 5.5 * 3600_000);
  const y = ist.getUTCFullYear(), m = ist.getUTCMonth(), d = ist.getUTCDate();
  const end = period === "MONTHLY" ? new Date(Date.UTC(y, m + 1, d - 1)) : new Date(Date.UTC(y + 1, m, d - 1));
  return endOfDayIST(new Date(end.getTime() - 5.5 * 3600_000 + 12 * 3600_000));
}

export type AccessStatus = "LIFETIME" | "ACTIVE" | "EXPIRING" | "READ_ONLY" | "BLOCKED" | "SUSPENDED";
export type Access = { status: AccessStatus; daysLeft: number | null; validUntil: Date | null; blockOn: Date | null; canWrite: boolean; canLogin: boolean };

/** What a business can do right now, based on its licence dates. */
export function accessFor(c: { active: boolean; validUntil: Date | string | null }, now = new Date()): Access {
  const validUntil = c.validUntil ? new Date(c.validUntil) : null;
  if (!c.active) return { status: "SUSPENDED", daysLeft: null, validUntil, blockOn: null, canWrite: false, canLogin: false };
  if (!validUntil) return { status: "LIFETIME", daysLeft: null, validUntil, blockOn: null, canWrite: true, canLogin: true };
  const blockOn = new Date(validUntil.getTime() + READ_ONLY_DAYS * DAY);
  const daysLeft = Math.ceil((validUntil.getTime() - now.getTime()) / DAY);
  if (now <= validUntil) return { status: daysLeft <= REMIND_DAYS ? "EXPIRING" : "ACTIVE", daysLeft, validUntil, blockOn, canWrite: true, canLogin: true };
  if (now <= blockOn) return { status: "READ_ONLY", daysLeft, validUntil, blockOn, canWrite: false, canLogin: true };
  return { status: "BLOCKED", daysLeft, validUntil, blockOn, canWrite: false, canLogin: false };
}

export const STATUS_LABEL: Record<AccessStatus, string> = {
  LIFETIME: "Lifetime", ACTIVE: "Active", EXPIRING: "Expiring soon", READ_ONLY: "Read-only", BLOCKED: "Blocked", SUSPENDED: "Suspended",
};

export const READ_ONLY_MESSAGE = "Your Pluto plan has expired – the CRM is read-only. Please contact Pluto to renew.";
