import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET() {
  try {
    const rows = await sql<any>(`
      SELECT
        c.name,
        c.short_name,
        c.segment::text,
        COALESCE(SUM(sh.revenue_bdt), 0)::float AS revenue,
        COALESCE(SUM(sh.gross_profit_bdt), 0)::float AS gross_profit,
        ROUND(COALESCE(AVG(sh.gross_margin_pct), 0)::numeric, 1)::float AS margin_pct
      FROM customers c
      LEFT JOIN sales_history sh ON sh.customer_id = c.id
        AND sh.period_month >= NOW() - INTERVAL '12 months'
      WHERE c.is_active IS NOT FALSE
      GROUP BY c.id, c.name, c.short_name, c.segment
      ORDER BY revenue DESC
      LIMIT 8`);
    return NextResponse.json(rows);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
