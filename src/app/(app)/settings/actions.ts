"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { and, eq, ne } from "drizzle-orm";
import { db, t } from "@/db";
import { adminActor, str, numf } from "@/lib/actor";
import { audit } from "@/lib/audit";

const ROLES = ["ADMIN", "MANAGER", "REP", "DELIVERY"] as const;
type Role = (typeof ROLES)[number];
const role = (v: string | null): Role => (ROLES.includes(v as Role) ? (v as Role) : "REP");

export async function saveCompany(f: FormData) {
  const a = await adminActor();
  await db.update(t.companies).set({
    name: str(f, "name")!, gstin: str(f, "gstin"), phone: str(f, "phone"), email: str(f, "email"), address: str(f, "address"), state: str(f, "state"),
    geofenceMeters: numf(f, "geofenceMeters", 150), inactiveDays: numf(f, "inactiveDays", 21), dayStartHour: numf(f, "dayStartHour", 10),
  }).where(eq(t.companies.id, a.companyId));
  await audit(a.companyId, a.userId, "update", "company", a.companyId);
  revalidatePath("/settings");
}

export async function addUser(f: FormData) {
  const a = await adminActor();
  const email = str(f, "email")!.toLowerCase();
  const exists = await db.query.users.findFirst({ where: eq(t.users.email, email) });
  if (exists) throw new Error("A user with this email already exists");
  await db.insert(t.users).values({
    companyId: a.companyId, name: str(f, "name")!, email, phone: str(f, "phone"), role: role(str(f, "role")), designation: str(f, "designation"),
    managerId: str(f, "managerId"), passwordHash: await bcrypt.hash(str(f, "password") ?? "pluto123", 10),
  });
  await audit(a.companyId, a.userId, "create", "user", email);
  revalidatePath("/settings");
}

export async function updateUser(id: string, f: FormData) {
  const a = await adminActor();
  const u = await db.query.users.findFirst({ where: and(eq(t.users.id, id), eq(t.users.companyId, a.companyId)) });
  if (!u) throw new Error("User not found");
  const email = str(f, "email")!.toLowerCase();
  const clash = await db.query.users.findFirst({ where: and(eq(t.users.email, email), ne(t.users.id, id)) });
  if (clash) throw new Error("Another user already uses this email");
  const newRole = role(str(f, "role"));
  if (id === a.userId && newRole !== "ADMIN") throw new Error("You can't remove your own admin access");
  const pw = str(f, "password");
  await db.update(t.users).set({
    name: str(f, "name")!, email, phone: str(f, "phone"), role: newRole, designation: str(f, "designation"), managerId: str(f, "managerId"),
    active: id === a.userId ? true : f.get("active") === "on",
    ...(pw ? { passwordHash: await bcrypt.hash(pw, 10) } : {}),
  }).where(eq(t.users.id, id));
  await audit(a.companyId, a.userId, "update", "user", id, { role: newRole, designation: str(f, "designation"), passwordReset: !!pw });
  redirect("/settings#team");
}

export async function toggleUser(id: string, active: boolean) {
  const a = await adminActor();
  if (id === a.userId) throw new Error("You can't deactivate yourself");
  await db.update(t.users).set({ active }).where(and(eq(t.users.id, id), eq(t.users.companyId, a.companyId)));
  revalidatePath("/settings");
}
