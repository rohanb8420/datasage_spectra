import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function GET() {
  try {
    const [totR, pipeR, wonLostR] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS total FROM opportunities`),
      pool.query(`
        SELECT
          COALESCE(SUM(CASE WHEN stage NOT IN ('won','lost') THEN value_bdt ELSE 0 END),0)::float AS pipeline_value,
          COALESCE(SUM(CASE WHEN stage NOT IN ('won','lost') THEN value_bdt * win_probability / 100 ELSE 0 END),0)::float AS weighted_value
        FROM opportunities WHERE is_active = true`),
      pool.query(`
        SELECT
          COUNT(CASE WHEN stage = 'won' THEN 1 END)::int AS won,
          COUNT(CASE WHEN stage = 'lost' THEN 1 END)::int AS lost
        FROM opportunities`),
    ]);

    const won = +wonLostR.rows[0].won;
    const lost = +wonLostR.rows[0].lost;
    const winRate = won + lost > 0 ? (won / (won + lost)) * 100 : 0;

    return NextResponse.json({
      total_opportunities: +totR.rows[0].total,
      pipeline_value: +pipeR.rows[0].pipeline_value,
      weighted_value: +pipeR.rows[0].weighted_value,
      win_rate_pct: Math.round(winRate * 10) / 10,
      won, lost,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
