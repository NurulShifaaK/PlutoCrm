"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, t } from "@/db";
import { actor, str, numf } from "@/lib/actor";
import { audit } from "@/lib/audit";

const vals = (f: FormData) => ({
  sku: str(f, "sku")!, name: str(f, "name")!, brand: str(f, "brand"), category: str(f, "category"), unit: str(f, "unit") ?? "pcs",
  price: numf(f, "price"), gstRate: numf(f, "gstRate", 18), stock: Math.round(numf(f, "stock")),
  mustSell: f.get("mustSell") === "on", active: f.get("active") !== "off",
});
export async function createProduct(f: FormData) {
  const a = await actor();
  const [p] = await db.insert(t.products).values({ companyId: a.companyId, ...vals(f) }).returning();
  await audit(a.companyId, a.userId, "create", "product", p.id);
  revalidatePath("/products");
}
export async function updateProduct(id: string, f: FormData) {
  const a = await actor();
  await db.update(t.products).set(vals(f)).where(and(eq(t.products.id, id), eq(t.products.companyId, a.companyId)));
  await audit(a.companyId, a.userId, "update", "product", id);
  redirect("/products");
}
