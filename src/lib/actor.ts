import "server-only";
import { requireUser, requireSuperAdmin } from "./auth";
/** Office server actions: admins and managers only (salesmen use /api/rep/sync, delivery uses /delivery). */
export async function actor() {
  const { user, company, superAdmin } = await requireUser(["ADMIN", "MANAGER"]);
  return { companyId: company.id, userId: user.id, user, company, superAdmin };
}
/** Admin-only server actions */
export async function adminActor() {
  const a = await actor();
  if (a.user.role !== "ADMIN") throw new Error("Only an admin can do this");
  return a;
}
export async function superActor() {
  const { user } = await requireSuperAdmin();
  return { userId: user.id, user };
}
export function str(f: FormData, k: string) {
  const v = f.get(k);
  return v == null || v === "" ? null : String(v).trim();
}
export function numf(f: FormData, k: string, d = 0) {
  const v = Number(f.get(k));
  return isNaN(v) ? d : v;
}
