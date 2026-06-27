import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = parseInt(params.id);
    const rows = await sql<any>(`
      SELECT o.id, o.reference, o.title, o.stage::text,
             COALESCE(o.value_bdt,0)::float AS value_bdt,
             COALESCE(o.win_probability,0)::float AS win_probability,
             o.expected_close_date, u.name AS owner_name
      FROM opportunities o
      LEFT JOIN users u ON u.id = o.owner_id
      WHERE o.customer_id = $1
      ORDER BY o.created_at DESC`, [id]);

    return NextResponse.json(rows.map((r) => ({
      ...r,
      expected_close_date: r.expected_close_date ? new Date(r.expected_close_date).toISOString().split("T")[0] : null,
    })));
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
