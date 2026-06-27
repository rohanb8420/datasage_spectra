import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const product_id = sp.get("product_id");
    const family_id = sp.get("family_id");
    const months_ahead = parseInt(sp.get("months_ahead") ?? "3");

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (product_id) {
      params.push(parseInt(product_id));
      conditions.push(`df.product_id = $${params.length}`);
    } else if (family_id) {
      params.push(parseInt(family_id));
      conditions.push(`df.product_id IN (SELECT id FROM products WHERE family_id = $${params.length})`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    params.push(months_ahead * 20);

    const rows = await sql<any>(`
      SELECT df.product_id, p.name AS product_name,
             df.period_month,
             COALESCE(df.forecast_quantity,0)::float AS forecast_quantity,
             COALESCE(df.lower_bound,0)::float AS lower_bound,
             COALESCE(df.upper_bound,0)::float AS upper_bound,
             COALESCE(df.available_stock,0)::float AS available_stock,
             COALESCE(df.open_po_quantity,0)::float AS open_po_quantity,
             COALESCE(df.expected_shortage,0)::float AS expected_shortage,
             COALESCE(df.expected_surplus,0)::float AS expected_surplus,
             df.suggested_reorder_date,
             COALESCE(df.suggested_order_quantity,0)::float AS suggested_order_quantity
      FROM demand_forecasts df
      JOIN products p ON p.id = df.product_id
      ${where}
      ORDER BY df.period_month
      LIMIT $${params.length}`,
      params
    );

    return NextResponse.json(rows.map((r: any) => ({
      product_id: r.product_id,
      product_name: r.product_name,
      period_month: r.period_month ? new Date(r.period_month).toISOString().substring(0, 7) : null,
      forecast_quantity: r.forecast_quantity,
      lower_bound: r.lower_bound,
      upper_bound: r.upper_bound,
      available_stock: r.available_stock,
      open_po_quantity: r.open_po_quantity,
      expected_shortage: r.expected_shortage,
      expected_surplus: r.expected_surplus,
      suggested_reorder_date: r.suggested_reorder_date ? new Date(r.suggested_reorder_date).toISOString().split("T")[0] : null,
      suggested_order_quantity: r.suggested_order_quantity,
    })));
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
