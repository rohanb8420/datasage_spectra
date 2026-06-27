import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

function expSmooth(values: number[], alpha = 0.3): number {
  let s = values[0];
  for (let i = 1; i < values.length; i++) s = alpha * values[i] + (1 - alpha) * s;
  return s;
}

export async function POST(req: NextRequest) {
  try {
    const { product_id, months_ahead = 3 } = await req.json();

    const rows = await sql<any>(`
      SELECT SUM(quantity)::float AS qty FROM demand_history
      WHERE product_id = $1 GROUP BY period_month ORDER BY period_month`, [product_id]);

    if (rows.length < 3) {
      return NextResponse.json({ error: "Insufficient historical data (need at least 3 months)" });
    }

    const quantities = rows.map((r: any) => +r.qty);
    const lastSmoothed = expSmooth(quantities);
    const today = new Date();
    const forecasts = [];

    for (let i = 1; i <= months_ahead; i++) {
      const d = new Date(today.getFullYear(), today.getMonth() + i, 1);
      const qty = Math.max(0, Math.round(lastSmoothed * (1 + (Math.random() * 0.1 - 0.05))));
      forecasts.push({
        period_month: d.toISOString().substring(0, 7),
        forecast_quantity: qty,
        lower_bound: Math.round(qty * 0.85),
        upper_bound: Math.round(qty * 1.15),
      });
    }

    return NextResponse.json({ product_id, forecasts, method: "exponential_smoothing" });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
