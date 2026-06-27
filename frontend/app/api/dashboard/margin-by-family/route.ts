import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET() {
  try {
    const rows = await sql<{ name: string; margin: string; revenue: string }>(`
      SELECT pf.name,
             AVG(sh.gross_margin_pct)::float AS margin,
             SUM(sh.revenue_bdt)::float AS revenue
      FROM sales_history sh
      JOIN products p ON p.id = sh.product_id
      JOIN product_families pf ON pf.id = p.family_id
      GROUP BY pf.name`);

    return NextResponse.json(
      rows.map((r) => ({
        family: r.name || "Other",
        margin_pct: Math.round((+r.margin || 0) * 10) / 10,
        revenue: +r.revenue || 0,
      }))
    );
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
