import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const product_id = sp.get("product_id");
    const months = parseInt(sp.get("months") ?? "24");

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (product_id) { params.push(parseInt(product_id)); conditions.push(`product_id = $${params.length}`); }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    params.push(months);

    const rows = await sql<any>(`
      SELECT product_id, period_month, SUM(quantity)::float AS quantity
      FROM demand_history
      ${where}
      GROUP BY product_id, period_month
      ORDER BY period_month DESC
      LIMIT $${params.length}`,
      params
    );

    return NextResponse.json(
      rows.reverse().map((r: any) => ({
        product_id: r.product_id,
        period_month: r.period_month ? new Date(r.period_month).toISOString().substring(0, 7) : null,
        quantity: +r.quantity || 0,
      }))
    );
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
