import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const family_id = sp.get("family_id");
    const product_type = sp.get("product_type");
    const search = sp.get("search");
    const page = parseInt(sp.get("page") ?? "1");
    const page_size = parseInt(sp.get("page_size") ?? "30");

    const conditions: string[] = ["p.is_active = true"];
    const params: unknown[] = [];

    if (family_id) { params.push(parseInt(family_id)); conditions.push(`p.family_id = $${params.length}`); }
    if (product_type) { params.push(product_type); conditions.push(`p.product_type = $${params.length}`); }
    if (search) { params.push(`%${search}%`); conditions.push(`p.name ILIKE $${params.length}`); }

    params.push(page_size);
    params.push((page - 1) * page_size);

    const rows = await sql<any>(`
      SELECT p.id, p.sku, p.name, p.product_type::text, pf.name AS family_name,
             p.unit, COALESCE(p.base_price,0)::float AS base_price,
             COALESCE(p.cost,0)::float AS cost,
             COALESCE(p.margin_pct,0)::float AS margin_pct,
             COALESCE(p.current_stock,0)::float AS current_stock,
             COALESCE(p.reorder_point,0)::float AS reorder_point,
             p.is_imported
      FROM products p
      LEFT JOIN product_families pf ON pf.id = p.family_id
      WHERE ${conditions.join(" AND ")}
      ORDER BY p.name
      LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    return NextResponse.json(rows);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
