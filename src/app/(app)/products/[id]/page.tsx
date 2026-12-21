import { notFound } from "next/navigation";
import { and, eq, isNotNull } from "drizzle-orm";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { Card, PageHeader } from "@/components/ui";
import { ProductForm } from "../ProductForm";
import { updateProduct } from "../actions";
export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { company } = await requireUser();
  const p = await db.query.products.findFirst({ where: and(eq(t.products.id, id), eq(t.products.companyId, company.id)) });
  if (!p) notFound();
  const brands = await db.selectDistinct({ v: t.products.brand }).from(t.products).where(and(eq(t.products.companyId, company.id), isNotNull(t.products.brand)));
  return (<><PageHeader title={p.name} crumbs={["Sales", "Products", "Edit"]} /><Card><ProductForm action={updateProduct.bind(null, id)} p={p} submit="Save changes" brands={brands.map((b) => b.v!)} /></Card></>);
}
