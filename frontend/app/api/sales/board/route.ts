import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

const ALL_STAGES = [
  "lead_identified","qualified","initial_meeting","site_survey","requirements_captured",
  "solution_design","boq_prepared","tender_rfp","bid_submitted","technical_evaluation",
  "commercial_negotiation","loi_expected","po_received","won","lost","on_hold",
];

export async function GET() {
  try {
    const rows = await sql<any>(`
      SELECT o.id, o.reference, o.title, o.customer_id, c.name AS customer_name,
             p.name AS product_name, o.project_type, o.stage::text,
             COALESCE(o.value_bdt,0)::float AS value_bdt,
             COALESCE(o.expected_margin_pct,0)::float AS expected_margin_pct,
             COALESCE(o.win_probability,0)::float AS win_probability,
             o.expected_close_date, o.tender_deadline,
             o.owner_id, u.name AS owner_name,
             o.risk::text, o.days_in_stage, o.notes
      FROM opportunities o
      LEFT JOIN customers c ON c.id = o.customer_id
      LEFT JOIN products p ON p.id = o.product_id
      LEFT JOIN users u ON u.id = o.owner_id
      WHERE o.is_active = true`);

    const board: Record<string, any[]> = Object.fromEntries(ALL_STAGES.map((s) => [s, []]));
    for (const o of rows) {
      const stage = o.stage ?? "lead_identified";
      if (board[stage]) board[stage].push(enrichOpp(o));
    }
    return NextResponse.json(board);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

function enrichOpp(o: any) {
  return {
    id: o.id, reference: o.reference, title: o.title,
    customer_id: o.customer_id, customer_name: o.customer_name,
    product_name: o.product_name, project_type: o.project_type,
    stage: o.stage, value_bdt: o.value_bdt,
    expected_margin_pct: o.expected_margin_pct,
    win_probability: o.win_probability,
    expected_close_date: o.expected_close_date ? new Date(o.expected_close_date).toISOString().split("T")[0] : null,
    tender_deadline: o.tender_deadline ? new Date(o.tender_deadline).toISOString().split("T")[0] : null,
    owner_id: o.owner_id, owner_name: o.owner_name,
    risk: o.risk, days_in_stage: o.days_in_stage ?? 0, notes: o.notes,
  };
}
