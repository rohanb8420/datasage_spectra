import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

const ALL_STAGES = [
  "requisition_raised","sourcing","vendors_contacted","rfq_issued","bids_received",
  "technical_evaluation","commercial_evaluation","negotiation","vendor_selected",
  "approval","po_issued","in_transit","delivered","closed",
];

export async function GET() {
  try {
    const rows = await sql<any>(`
      SELECT r.id, r.reference, r.title, r.item_category, r.stage::text,
             r.required_by_date, COALESCE(r.estimated_value_bdt,0)::float AS estimated_value_bdt,
             r.quotation_count, r.risk::text, r.urgency::text,
             r.approval_status::text, r.created_at,
             u.name AS buyer_name, r.buyer_id,
             c.name AS customer_name,
             p.name AS project_name
      FROM requisitions r
      LEFT JOIN users u ON u.id = r.buyer_id
      LEFT JOIN customers c ON c.id = r.customer_id
      LEFT JOIN projects p ON p.id = r.project_id
      WHERE r.is_active = true
      ORDER BY r.created_at DESC`);

    const board: Record<string, any[]> = Object.fromEntries(ALL_STAGES.map((s) => [s, []]));
    for (const r of rows) {
      const stage = r.stage ?? "requisition_raised";
      if (board[stage]) board[stage].push(enrichRequisition(r));
    }
    return NextResponse.json(board);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

function enrichRequisition(r: any) {
  return {
    id: r.id, reference: r.reference, title: r.title,
    item_category: r.item_category, customer_name: r.customer_name,
    project_name: r.project_name, stage: r.stage,
    required_by_date: r.required_by_date,
    estimated_value_bdt: r.estimated_value_bdt,
    buyer_name: r.buyer_name, buyer_id: r.buyer_id,
    quotation_count: r.quotation_count ?? 0,
    risk: r.risk, urgency: r.urgency,
    approval_status: r.approval_status,
    created_at: r.created_at,
  };
}
