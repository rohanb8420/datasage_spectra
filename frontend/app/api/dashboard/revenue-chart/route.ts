import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const months = parseInt(req.nextUrl.searchParams.get("months") ?? "12");
    const rows = await sql<{ period_month: Date; revenue: string; gross_profit: string }>(`
      SELECT period_month,
             SUM(revenue_bdt)::float AS revenue,
             SUM(gross_profit_bdt)::float AS gross_profit
      FROM sales_history
      GROUP BY period_month
      ORDER BY period_month DESC
      LIMIT $1`,
      [months]
    );
    const data = rows.reverse().map((r) => ({
      month: r.period_month
        ? new Date(r.period_month).toLocaleDateString("en-GB", { month: "short", year: "numeric" })
        : "",
      revenue: +r.revenue || 0,
      gross_profit: +r.gross_profit || 0,
    }));
    return NextResponse.json(data);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
