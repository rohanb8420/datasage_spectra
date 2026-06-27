import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = parseInt(params.id);
    const rows = await sql<any>(`
      SELECT p.id, p.reference, p.name, p.project_type::text, p.status::text,
             COALESCE(p.contract_value,0)::float AS contract_value,
             COALESCE(p.completion_pct,0)::float AS completion_pct,
             COALESCE(p.margin_pct,0)::float AS margin_pct,
             u.name AS project_manager_name,
             p.start_date, p.end_date
      FROM projects p
      LEFT JOIN users u ON u.id = p.project_manager_id
      WHERE p.customer_id = $1
      ORDER BY p.start_date DESC`, [id]);

    return NextResponse.json(rows.map((r) => ({
      ...r,
      start_date: r.start_date ? new Date(r.start_date).toISOString().split("T")[0] : null,
      end_date: r.end_date ? new Date(r.end_date).toISOString().split("T")[0] : null,
    })));
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
