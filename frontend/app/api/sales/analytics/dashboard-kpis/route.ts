import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function GET() {
  try {
    const [pipeR, revenueR, stagesR, topOppsR, byOwnerR] = await Promise.all([
      pool.query(`
        SELECT
          COUNT(*)::int AS total_opps,
          COUNT(CASE WHEN stage NOT IN ('won','lost','on_hold') THEN 1 END)::int AS active_opps,
          COALESCE(SUM(CASE WHEN stage NOT IN ('won','lost','on_hold') THEN value_bdt END), 0)::float AS pipeline_value,
          COALESCE(SUM(CASE WHEN stage NOT IN ('won','lost') THEN value_bdt * win_probability / 100 END), 0)::float AS weighted_value,
          COUNT(CASE WHEN stage = 'won' THEN 1 END)::int AS won_count,
          COUNT(CASE WHEN stage = 'lost' THEN 1 END)::int AS lost_count,
          COUNT(CASE WHEN risk = 'high' AND stage NOT IN ('won','lost') THEN 1 END)::int AS at_risk,
          ROUND((COUNT(CASE WHEN stage = 'won' THEN 1 END)::float /
            NULLIF(COUNT(CASE WHEN stage IN ('won','lost') THEN 1 END), 0) * 100)::numeric, 1)::float AS win_rate,
          ROUND(AVG(CASE WHEN stage NOT IN ('won','lost') THEN expected_margin_pct END)::numeric, 1)::float AS avg_margin
        FROM opportunities WHERE is_active = true`),
      pool.query(`
        SELECT
          COALESCE(SUM(CASE WHEN period_month >= DATE_TRUNC('month', CURRENT_DATE) THEN revenue_bdt END), 0)::float AS revenue_mtd,
          COALESCE(SUM(CASE WHEN period_month >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month')
            AND period_month < DATE_TRUNC('month', CURRENT_DATE) THEN revenue_bdt END), 0)::float AS revenue_last_month,
          COALESCE(SUM(CASE WHEN period_month >= DATE_TRUNC('year', CURRENT_DATE) THEN revenue_bdt END), 0)::float AS revenue_ytd
        FROM sales_history`),
      pool.query(`
        SELECT stage::text, COUNT(*)::int AS count,
          COALESCE(SUM(value_bdt), 0)::float AS value,
          ROUND(AVG(win_probability)::numeric, 0)::int AS avg_prob
        FROM opportunities
        WHERE stage NOT IN ('won','lost','on_hold') AND is_active = true
        GROUP BY stage ORDER BY value DESC`),
      pool.query(`
        SELECT o.reference, o.title, o.value_bdt::float, o.stage::text,
          o.win_probability::int, c.name AS customer_name,
          u.name AS owner_name, o.risk::text
        FROM opportunities o
        LEFT JOIN customers c ON c.id = o.customer_id
        LEFT JOIN users u ON u.id = o.owner_id
        WHERE o.stage NOT IN ('won','lost','on_hold') AND o.is_active = true
        ORDER BY o.value_bdt DESC LIMIT 8`),
      pool.query(`
        SELECT u.name AS owner, COUNT(o.id)::int AS opps,
          COALESCE(SUM(o.value_bdt), 0)::float AS pipeline,
          ROUND(AVG(o.win_probability)::numeric, 0)::int AS avg_prob,
          COUNT(CASE WHEN o.stage = 'won' THEN 1 END)::int AS won
        FROM users u
        LEFT JOIN opportunities o ON o.owner_id = u.id AND o.is_active = true
        WHERE u.role IN ('sales_executive','head_of_sales')
        GROUP BY u.id, u.name ORDER BY pipeline DESC`),
    ]);

    return NextResponse.json({
      ...pipeR.rows[0],
      ...revenueR.rows[0],
      stages: stagesR.rows,
      top_opportunities: topOppsR.rows,
      by_owner: byOwnerR.rows,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
