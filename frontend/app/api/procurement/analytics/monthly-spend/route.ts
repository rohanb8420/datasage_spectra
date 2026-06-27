import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET() {
  try {
    const rows = await sql<{ issue_date: Date; spend: string }>(`
      SELECT DATE_TRUNC('month', issue_date) AS issue_date, SUM(total_value_bdt)::float AS spend
      FROM purchase_orders
      WHERE issue_date IS NOT NULL
      GROUP BY 1
      ORDER BY 1`);

    return NextResponse.json(
      rows.map((r) => ({
        month: r.issue_date
          ? new Date(r.issue_date).toLocaleDateString("en-GB", { month: "short", year: "numeric" })
          : "",
        spend: +r.spend || 0,
      }))
    );
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
