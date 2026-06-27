import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const top_n = parseInt(req.nextUrl.searchParams.get("top_n") ?? "10");

    const rows = await sql<any>(`
      SELECT c.id AS customer_id, c.name AS customer_name, c.segment::text AS segment,
             COALESCE(c.health_score,75)::float AS health_score,
             COALESCE(c.overdue_balance,0)::float AS overdue_balance,
             SUM(sh.revenue_bdt)::float AS revenue_ytd,
             SUM(sh.gross_profit_bdt)::float AS gross_profit_ytd
      FROM sales_history sh
      JOIN customers c ON c.id = sh.customer_id
      GROUP BY c.id, c.name, c.segment, c.health_score, c.overdue_balance
      ORDER BY revenue_ytd DESC
      LIMIT $1`, [top_n]);

    return NextResponse.json(rows.map((r: any) => ({
      customer_id: r.customer_id, customer_name: r.customer_name,
      segment: r.segment, health_score: +r.health_score,
      overdue_balance: +r.overdue_balance,
      revenue_ytd: +r.revenue_ytd, gross_profit_ytd: +r.gross_profit_ytd,
      margin_pct: r.revenue_ytd > 0 ? Math.round((+r.gross_profit_ytd / +r.revenue_ytd) * 1000) / 10 : 0,
    })));
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
