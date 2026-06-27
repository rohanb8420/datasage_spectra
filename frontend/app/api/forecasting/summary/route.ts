import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function GET() {
  try {
    const r = await pool.query(`
      SELECT
        COUNT(DISTINCT product_id)::int AS total_forecasted_products,
        COUNT(CASE WHEN expected_shortage > 0 THEN 1 END)::int AS shortage_alerts,
        COUNT(CASE WHEN expected_surplus > 0 THEN 1 END)::int AS surplus_products
      FROM demand_forecasts`);

    return NextResponse.json(r.rows[0]);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
