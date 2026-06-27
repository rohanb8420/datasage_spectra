import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

const FUNNEL_STAGES = [
  { label: "Lead Identified", value: "lead_identified" },
  { label: "Qualified", value: "qualified" },
  { label: "Solution Design", value: "solution_design" },
  { label: "BOQ Prepared", value: "boq_prepared" },
  { label: "Bid Submitted", value: "bid_submitted" },
  { label: "Negotiation", value: "commercial_negotiation" },
  { label: "Won", value: "won" },
];

export async function GET() {
  try {
    const rows = await sql<{ stage: string; count: string; value: string }>(`
      SELECT stage::text,
             COUNT(*)::int AS count,
             COALESCE(SUM(value_bdt),0)::float AS value
      FROM opportunities
      WHERE stage = ANY($1)
      GROUP BY stage`,
      [FUNNEL_STAGES.map((s) => s.value)]
    );

    const byStage = Object.fromEntries(rows.map((r) => [r.stage, r]));
    return NextResponse.json(
      FUNNEL_STAGES.map((s) => ({
        stage: s.label,
        count: +(byStage[s.value]?.count ?? 0),
        value: +(byStage[s.value]?.value ?? 0),
      }))
    );
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
