import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = parseInt(params.id);
    const months = parseInt(req.nextUrl.searchParams.get("months") ?? "12");

    const rows = await sql<any>(`
      SELECT period_month,
             SUM(revenue_bdt)::float AS revenue,
             SUM(gross_profit_bdt)::float AS gross_profit
      FROM sales_history
      WHERE customer_id = $1
      GROUP BY period_month
      ORDER BY period_month DESC
      LIMIT $2`, [id, months]);

    return NextResponse.json(
      rows.reverse().map((r) => ({
        month: r.period_month
          ? new Date(r.period_month).toLocaleDateString("en-GB", { month: "short", year: "numeric" })
          : "",
        revenue: +r.revenue || 0,
        gross_profit: +r.gross_profit || 0,
      }))
    );
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
