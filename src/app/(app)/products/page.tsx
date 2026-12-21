import Link from "next/link";
import { and, asc, eq, ilike, isNotNull, sql } from "drizzle-orm";
import { Upload, Download } from "lucide-react";
import { db, t } from "@/db";
import { requireUser } from "@/lib/auth";
import { inr, num } from "@/lib/format";
import { Card, PageHeader, Badge, SearchBox } from "@/components/ui";
import { ProductForm } from "./ProductForm";
import { createProduct } from "./actions";

export default async function Products({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { company } = await requireUser();
  const { q } = await searchParams;
  const rows = await db.select({
    p: t.products,
    sold30: sql<number>`coalesce((select sum(oi.qty) from order_items oi join orders o on o.id = oi.order_id where oi.product_id = "products"."id" and o.created_at > now() - interval '30 days'),0)::int`,
  }).from(t.products).where(and(eq(t.products.companyId, company.id), q ? ilike(t.products.name, `%${q}%`) : undefined)).orderBy(asc(t.products.brand), asc(t.products.name));
  const brands = await db.selectDistinct({ v: t.products.brand }).from(t.products).where(and(eq(t.products.companyId, company.id), isNotNull(t.products.brand)));
  return (
    <>
      <PageHeader title="Products" crumbs={["Sales", "Products"]}>
        <form><SearchBox defaultValue={q} placeholder="Search products…" /></form>
        <a href="/api/export/products" className="pill-ghost"><Download size={15} /> Export</a>
        <Link href="/import" className="pill-ghost"><Upload size={15} /> Import Excel</Link>
      </PageHeader>
      <Card title="Add product" className="mb-4"><ProductForm action={createProduct} submit="Add product" brands={brands.map((b) => b.v!)} /></Card>
      <Card>
        <div className="overflow-x-auto -mx-5 -my-2"><table className="tbl">
          <thead><tr><th>Product</th><th>SKU</th><th>Brand</th><th>Category</th><th className="text-right">Price</th><th className="text-right">GST</th><th className="text-right">Stock</th><th className="text-right">Sold (30d)</th><th></th></tr></thead>
          <tbody>{rows.map(({ p, sold30 }) => (
            <tr key={p.id} className={p.active ? "" : "opacity-50"}>
              <td><Link href={`/products/${p.id}`} className="font-medium hover:text-brand">{p.name}</Link></td><td className="text-ink-soft">{p.sku}</td><td>{p.brand ?? "—"}</td><td>{p.category}</td>
              <td className="text-right">{inr(p.price)}</td><td className="text-right">{p.gstRate}%</td>
              <td className="text-right"><span className={p.stock < 100 ? "text-[#C42B2B] font-semibold" : ""}>{num(p.stock)}</span></td>
              <td className="text-right">{num(sold30)}</td>
              <td className="text-right space-x-1">{p.mustSell && <Badge tone="blue">Must-sell</Badge>}{p.stock < 100 && <Badge tone="red">Low stock</Badge>}</td>
            </tr>))}</tbody>
        </table></div>
      </Card>
    </>
  );
}
