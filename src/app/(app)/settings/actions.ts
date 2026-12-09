"use server";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { and, eq } from "drizzle-orm";
import { db, t } from "@/db";
import { actor, str, numf } from "@/lib/actor";
import { audit } from "@/lib/audit";

async function admin() {
  const a = await actor();
  if (a.user.role !== "ADMIN") throw new Error("Only admins can change settings");
  return a;
}
export async function saveCompany(f: FormData) {
  const a = await admin();
  await db.update(t.companies).set({
    name: str(f, "name")!, gstin: str(f, "gstin"), phone: str(f, "phone"), email: str(f, "email"), address: str(f, "address"), state: str(f, "state"),
    geofenceMeters: numf(f, "geofenceMeters", 150), inactiveDays: numf(f, "inactiveDays", 21), dayStartHour: numf(f, "dayStartHour", 10),
    whatsappAllowance: numf(f, "whatsappAllowance", 5000), aiMinutesAllowance: numf(f, "aiMinutesAllowance", 200),
  }).where(eq(t.companies.id, a.companyId));
  await audit(a.companyId, a.userId, "update", "company", a.companyId);
  revalidatePath("/settings");
}
export async function setPlan(plan: "BASIC" | "PRO" | "PROMAX" | "CUSTOM") {
  const a = await admin();
  // In production this happens after payment (Razorpay/Stripe webhook).
  await db.update(t.companies).set({ plan }).where(eq(t.companies.id, a.companyId));
  await audit(a.companyId, a.userId, "plan", "company", a.companyId, { plan });
  revalidatePath("/", "layout");
}
export async function addUser(f: FormData) {
  const a = await admin();
  const email = str(f, "email")!.toLowerCase();
  const exists = await db.query.users.findFirst({ where: eq(t.users.email, email) });
  if (exists) throw new Error("A user with this email already exists");
  await db.insert(t.users).values({ companyId: a.companyId, name: str(f, "name")!, email, phone: str(f, "phone"), role: (str(f, "role") ?? "REP") as "REP",
    managerId: str(f, "managerId"), passwordHash: await bcrypt.hash(str(f, "password") ?? "pluto123", 10) });
  await audit(a.companyId, a.userId, "create", "user", email);
  revalidatePath("/settings");
}
export async function toggleUser(id: string, active: boolean) {
  const a = await admin();
  if (id === a.userId) throw new Error("You can't deactivate yourself");
  await db.update(t.users).set({ active }).where(and(eq(t.users.id, id), eq(t.users.companyId, a.companyId)));
  revalidatePath("/settings");
}
