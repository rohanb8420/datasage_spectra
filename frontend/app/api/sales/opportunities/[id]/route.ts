import { NextRequest, NextResponse } from "next/server";
import { sqlOne, sql } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = parseInt(params.id);
    const o = await sqlOne<any>(`
      SELECT o.id, o.reference, o.title, o.customer_id, c.name AS customer_name,
             p.name AS product_name, o.project_type, o.stage::text,
             COALESCE(o.value_bdt,0)::float AS value_bdt,
             COALESCE(o.expected_margin_pct,0)::float AS expected_margin_pct,
             COALESCE(o.win_probability,0)::float AS win_probability,
             o.expected_close_date, o.tender_deadline,
             o.owner_id, u.name AS owner_name, o.risk::text, o.days_in_stage, o.notes
      FROM opportunities o
      LEFT JOIN customers c ON c.id = o.customer_id
      LEFT JOIN products p ON p.id = o.product_id
      LEFT JOIN users u ON u.id = o.owner_id
      WHERE o.id = $1`, [id]);

    if (!o) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const activities = await sql<any>(`
      SELECT oa.id, oa.activity_type, oa.description, u.name AS performed_by, oa.created_at
      FROM opportunity_activities oa
      LEFT JOIN users u ON u.id = oa.performed_by_id
      WHERE oa.opportunity_id = $1
      ORDER BY oa.created_at DESC`, [id]);

    return NextResponse.json({
      ...o,
      expected_close_date: o.expected_close_date ? new Date(o.expected_close_date).toISOString().split("T")[0] : null,
      tender_deadline: o.tender_deadline ? new Date(o.tender_deadline).toISOString().split("T")[0] : null,
      activities: activities.map((a) => ({
        id: a.id, activity_type: a.activity_type, description: a.description,
        performed_by: a.performed_by, created_at: a.created_at,
      })),
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
