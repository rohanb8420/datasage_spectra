import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

const BUCKETS = [
  { label: "Current", min: 0, max: 30 },
  { label: "31-60 Days", min: 31, max: 60 },
  { label: "61-90 Days", min: 61, max: 90 },
  { label: "91-120 Days", min: 91, max: 120 },
  { label: "120+ Days", min: 121, max: 9999 },
];

export async function GET() {
  try {
    const rows = await sql<{ min_days: number; max_days: number; amount: string; count: string }>(`
      SELECT
        CASE
          WHEN days_overdue <= 30 THEN 0 WHEN days_overdue <= 60 THEN 31
          WHEN days_overdue <= 90 THEN 61 WHEN days_overdue <= 120 THEN 91
          ELSE 121
        END AS min_days,
        COALESCE(SUM(outstanding_amount),0)::float AS amount,
        COUNT(*)::int AS count
      FROM invoices
      WHERE status IN ('sent','partially_paid','overdue')
      GROUP BY 1`);

    const byMin = Object.fromEntries(rows.map((r) => [+r.min_days, r]));
    return NextResponse.json(
      BUCKETS.map((b) => ({
        bucket: b.label,
        amount: +(byMin[b.min]?.amount ?? 0),
        count: +(byMin[b.min]?.count ?? 0),
      }))
    );
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
