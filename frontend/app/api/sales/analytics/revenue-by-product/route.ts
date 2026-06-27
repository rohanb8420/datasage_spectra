import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET() {
  try {
    const rows = await sql<{ name: string; revenue: string }>(`
      SELECT p.name, SUM(sh.revenue_bdt)::float AS revenue
      FROM sales_history sh
      JOIN products p ON p.id = sh.product_id
      GROUP BY p.name
      ORDER BY revenue DESC
      LIMIT 10`);

    return NextResponse.json(rows.map((r) => ({ product: r.name, revenue: +r.revenue || 0 })));
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
