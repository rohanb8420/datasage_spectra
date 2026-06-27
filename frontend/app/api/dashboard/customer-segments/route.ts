import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET() {
  try {
    const rows = await sql<any>(`
      SELECT
        c.segment::text AS segment,
        COUNT(DISTINCT c.id)::int AS customer_count,
        COALESCE(SUM(sh.revenue_bdt), 0)::float AS revenue,
        ROUND(COALESCE(AVG(sh.gross_margin_pct), 0)::numeric, 1)::float AS avg_margin
      FROM customers c
      LEFT JOIN sales_history sh ON sh.customer_id = c.id
        AND sh.period_month >= NOW() - INTERVAL '12 months'
      WHERE c.is_active IS NOT FALSE
      GROUP BY c.segment
      ORDER BY revenue DESC`);
    return NextResponse.json(rows);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
