import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function GET() {
  try {
    const [reqR, poR, vendR, stagesR] = await Promise.all([
      pool.query(`
        SELECT
          COUNT(CASE WHEN stage NOT IN ('closed','delivered') THEN 1 END)::int AS active_tenders,
          COALESCE(SUM(CASE WHEN stage NOT IN ('closed','delivered') THEN estimated_value_bdt END), 0)::float AS active_value,
          COUNT(CASE WHEN risk IN ('high','critical') AND stage NOT IN ('closed','delivered') THEN 1 END)::int AS high_risk,
          COUNT(CASE WHEN urgency = 'critical' AND stage NOT IN ('closed','delivered') THEN 1 END)::int AS critical_count,
          COUNT(CASE WHEN required_by_date < CURRENT_DATE AND stage NOT IN ('closed','delivered') THEN 1 END)::int AS overdue_count
        FROM requisitions WHERE is_active = true`),
      pool.query(`
        SELECT
          COUNT(*)::int AS total_pos,
          COALESCE(SUM(total_value_bdt), 0)::float AS total_spend_ytd,
          COUNT(CASE WHEN is_late THEN 1 END)::int AS late_pos,
          COALESCE(AVG(total_value_bdt), 0)::float AS avg_po_value
        FROM purchase_orders
        WHERE issue_date >= DATE_TRUNC('year', CURRENT_DATE)`),
      pool.query(`
        SELECT
          COUNT(*)::int AS total_vendors,
          COUNT(CASE WHEN overall_risk = 'high' THEN 1 END)::int AS high_risk_vendors,
          ROUND(AVG(on_time_delivery_pct)::numeric, 1)::float AS avg_otd,
          ROUND(AVG(defect_rate_pct)::numeric, 2)::float AS avg_defect_rate
        FROM vendors WHERE is_active IS NOT FALSE`),
      pool.query(`
        SELECT stage::text, COUNT(*)::int AS count,
          COALESCE(SUM(estimated_value_bdt), 0)::float AS value
        FROM requisitions
        WHERE stage NOT IN ('closed','delivered') AND is_active = true
        GROUP BY stage ORDER BY count DESC`),
    ]);

    return NextResponse.json({
      ...reqR.rows[0],
      ...poR.rows[0],
      ...vendR.rows[0],
      stages: stagesR.rows,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
