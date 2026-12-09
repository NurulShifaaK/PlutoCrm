import "server-only";
import { requireUser } from "./auth";
/** Office server actions: admins and managers only (salesmen use the /api/rep/sync API). */
export async function actor() {
  const { user, company } = await requireUser(["ADMIN", "MANAGER"]);
  return { companyId: company.id, userId: user.id, user, company };
}
export function str(f: FormData, k: string) {
  const v = f.get(k);
  return v == null || v === "" ? null : String(v).trim();
}
export function numf(f: FormData, k: string, d = 0) {
  const v = Number(f.get(k));
  return isNaN(v) ? d : v;
}
