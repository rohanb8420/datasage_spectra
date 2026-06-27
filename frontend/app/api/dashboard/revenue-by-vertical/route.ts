import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET() {
  try {
    const rows = await sql<{ business_vertical: string; revenue: string; margin: string }>(`
      SELECT business_vertical,
             SUM(revenue_bdt)::float AS revenue,
             AVG(gross_margin_pct)::float AS margin
      FROM sales_history
      WHERE business_vertical IS NOT NULL
      GROUP BY business_vertical`);

    return NextResponse.json(
      rows.map((r) => ({
        vertical: r.business_vertical || "Other",
        revenue: +r.revenue || 0,
        margin_pct: Math.round((+r.margin || 0) * 10) / 10,
      }))
    );
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
