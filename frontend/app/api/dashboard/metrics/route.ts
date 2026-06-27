import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function GET() {
  try {
    const [currR, lastR, pipeR, procR, recR, latePOsR, demandR] =
      await Promise.all([
        pool.query(`
          SELECT
            COALESCE(SUM(revenue_bdt),0)::float AS revenue,
            COALESCE(SUM(gross_profit_bdt),0)::float AS gp
          FROM sales_history
          WHERE period_month >= DATE_TRUNC('month', CURRENT_DATE)`),
        pool.query(`
          SELECT COALESCE(SUM(revenue_bdt),0)::float AS revenue
          FROM sales_history
          WHERE period_month >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month')
            AND period_month < DATE_TRUNC('month', CURRENT_DATE)`),
        pool.query(`
          SELECT
            COALESCE(SUM(CASE WHEN stage NOT IN ('won','lost','on_hold') THEN value_bdt ELSE 0 END),0)::float AS active,
            COALESCE(SUM(CASE WHEN stage NOT IN ('won','lost') THEN value_bdt * win_probability / 100 ELSE 0 END),0)::float AS weighted,
            COUNT(CASE WHEN risk = 'high' AND stage NOT IN ('won','lost') THEN 1 END)::int AS at_risk
          FROM opportunities WHERE is_active = true`),
        pool.query(`
          SELECT COALESCE(SUM(estimated_value_bdt),0)::float AS v
          FROM requisitions WHERE stage NOT IN ('closed','delivered') AND is_active = true`),
        pool.query(`
          SELECT
            COALESCE(SUM(CASE WHEN status IN ('sent','partially_paid','overdue') THEN outstanding_amount ELSE 0 END),0)::float AS outstanding,
            COALESCE(SUM(CASE WHEN status = 'overdue' THEN outstanding_amount ELSE 0 END),0)::float AS overdue
          FROM invoices`),
        pool.query(`SELECT COUNT(*)::int AS v FROM purchase_orders WHERE is_late = true`),
        pool.query(`
          SELECT
            COALESCE(SUM(forecast_quantity),1)::float AS total,
            COALESCE(SUM(expected_shortage),0)::float AS shortage
          FROM demand_forecasts`),
      ]);

    const revenue = +currR.rows[0].revenue;
    const gp = +currR.rows[0].gp;
    const lastRevenue = +lastR.rows[0].revenue;
    const momPct = lastRevenue > 0 ? ((revenue - lastRevenue) / lastRevenue) * 100 : 0;
    const pipe = pipeR.rows[0];
    const rec = recR.rows[0];
    const dem = demandR.rows[0];
    const totalForecast = +dem.total || 1;
    const demandVsSupply = Math.max(0, Math.min(100, (1 - +dem.shortage / totalForecast) * 100));

    return NextResponse.json({
      revenue_this_month: revenue,
      revenue_last_month: lastRevenue,
      revenue_mom_pct: Math.round(momPct * 10) / 10,
      gross_margin_pct: revenue > 0 ? Math.round((gp / revenue) * 1000) / 10 : 0,
      gross_margin_bdt: gp,
      active_pipeline_value: +pipe.active,
      weighted_pipeline_value: +pipe.weighted,
      open_procurement_value: +procR.rows[0].v,
      outstanding_receivables: +rec.outstanding,
      overdue_receivables: +rec.overdue,
      at_risk_tenders: +pipe.at_risk,
      at_risk_pos: +latePOsR.rows[0].v,
      demand_vs_supply_pct: Math.round(demandVsSupply * 10) / 10,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
