import { NextRequest, NextResponse } from "next/server";
import { sqlOne, pool } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = parseInt(params.id);

    const [p, revR] = await Promise.all([
      sqlOne<any>(`
        SELECT p.id, p.sku, p.name, p.description, p.product_type::text,
               p.family_id, pf.name AS family_name, p.unit,
               COALESCE(p.base_price,0)::float AS base_price,
               COALESCE(p.cost,0)::float AS cost,
               COALESCE(p.margin_pct,0)::float AS margin_pct,
               COALESCE(p.current_stock,0)::float AS current_stock,
               COALESCE(p.reorder_point,0)::float AS reorder_point,
               p.lead_time_days, p.is_imported, p.country_of_origin, p.hs_code
        FROM products p
        LEFT JOIN product_families pf ON pf.id = p.family_id
        WHERE p.id = $1`, [id]),
      pool.query(`SELECT COALESCE(SUM(revenue_bdt),0)::float AS v FROM sales_history WHERE product_id = $1`, [id]),
    ]);

    if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 });

    return NextResponse.json({ ...p, revenue_ytd: +revR.rows[0].v });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
