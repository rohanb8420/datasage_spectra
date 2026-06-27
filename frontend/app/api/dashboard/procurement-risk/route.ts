import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET() {
  try {
    const rows = await sql<{
      id: number; reference: string; title: string; stage: string;
      risk: string; estimated_value_bdt: string; buyer_name: string;
    }>(`
      SELECT r.id, r.reference, r.title, r.stage::text, r.risk::text,
             COALESCE(r.estimated_value_bdt,0)::float AS estimated_value_bdt,
             COALESCE(u.name,'Unassigned') AS buyer_name
      FROM requisitions r
      LEFT JOIN users u ON u.id = r.buyer_id
      WHERE r.risk IN ('high','critical')
        AND r.stage NOT IN ('closed','delivered')
        AND r.is_active = true
      ORDER BY r.estimated_value_bdt DESC
      LIMIT 10`);

    return NextResponse.json(
      rows.map((r) => ({
        requisition_id: r.id,
        reference: r.reference ?? "",
        title: r.title,
        stage: r.stage,
        risk: r.risk,
        days_overdue: 0,
        value_bdt: +r.estimated_value_bdt,
        buyer_name: r.buyer_name,
      }))
    );
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
