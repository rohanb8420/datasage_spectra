import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET() {
  try {
    const rows = await sql<any>(`
      SELECT
        EXTRACT(MONTH FROM period_month)::int AS month_num,
        TO_CHAR(period_month, 'Mon') AS month,
        COALESCE(SUM(CASE WHEN EXTRACT(YEAR FROM period_month) = EXTRACT(YEAR FROM CURRENT_DATE)
          THEN revenue_bdt ELSE 0 END), 0)::float AS current_year,
        COALESCE(SUM(CASE WHEN EXTRACT(YEAR FROM period_month) = EXTRACT(YEAR FROM CURRENT_DATE) - 1
          THEN revenue_bdt ELSE 0 END), 0)::float AS last_year
      FROM sales_history
      WHERE period_month >= DATE_TRUNC('year', CURRENT_DATE - INTERVAL '1 year')
      GROUP BY month_num, month
      ORDER BY month_num`);
    return NextResponse.json(rows);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
