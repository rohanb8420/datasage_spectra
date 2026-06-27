import { NextRequest, NextResponse } from "next/server";
import { sql, sqlOne } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = parseInt(params.id);
    const r = await sqlOne<any>(`
      SELECT r.id, r.reference, r.title, r.item_category, r.specifications, r.stage::text,
             r.required_by_date, COALESCE(r.estimated_value_bdt,0)::float AS estimated_value_bdt,
             r.quotation_count, r.risk::text, r.urgency::text,
             r.approval_status::text, r.ai_recommendation, r.notes, r.created_at,
             u.name AS buyer_name, r.buyer_id,
             c.name AS customer_name,
             p.name AS project_name
      FROM requisitions r
      LEFT JOIN users u ON u.id = r.buyer_id
      LEFT JOIN customers c ON c.id = r.customer_id
      LEFT JOIN projects p ON p.id = r.project_id
      WHERE r.id = $1`, [id]);

    if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const quotations = await sql<any>(`
      SELECT rq.id, rq.vendor_id, v.name AS vendor_name,
             COALESCE(rq.quoted_price,0)::float, COALESCE(rq.freight,0)::float,
             COALESCE(rq.customs,0)::float, COALESCE(rq.installation,0)::float,
             rq.lead_time_days, rq.payment_terms, rq.warranty_months,
             COALESCE(rq.technical_compliance_pct,0)::float,
             COALESCE(rq.quality_score,0)::float,
             COALESCE(rq.on_time_delivery_pct,0)::float,
             COALESCE(rq.total_landed_cost,0)::float,
             COALESCE(rq.risk_adjusted_cost,0)::float,
             rq.is_recommended, rq.recommendation_reason
      FROM requisition_quotations rq
      LEFT JOIN vendors v ON v.id = rq.vendor_id
      WHERE rq.requisition_id = $1`, [id]);

    return NextResponse.json({
      ...r,
      quotations: quotations.map((q) => ({
        id: q.id, vendor_id: q.vendor_id, vendor_name: q.vendor_name,
        quoted_price: +q.quoted_price, freight: +q.freight,
        customs: +q.customs, installation: +q.installation,
        lead_time_days: q.lead_time_days, payment_terms: q.payment_terms,
        warranty_months: q.warranty_months,
        technical_compliance_pct: +q.technical_compliance_pct,
        quality_score: +q.quality_score,
        on_time_delivery_pct: +q.on_time_delivery_pct,
        total_landed_cost: +q.total_landed_cost,
        risk_adjusted_cost: +q.risk_adjusted_cost,
        is_recommended: q.is_recommended,
        recommendation_reason: q.recommendation_reason,
      })),
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
