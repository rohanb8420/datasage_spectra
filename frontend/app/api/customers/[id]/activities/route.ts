import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = parseInt(params.id);
    const limit = parseInt(req.nextUrl.searchParams.get("limit") ?? "40");

    const rows = await sql<any>(`
      SELECT oa.id, oa.activity_type, oa.description,
             COALESCE(u.name,'System') AS performed_by,
             o.title AS opportunity_title, o.reference AS opportunity_ref,
             oa.created_at
      FROM opportunity_activities oa
      JOIN opportunities o ON o.id = oa.opportunity_id
      LEFT JOIN users u ON u.id = oa.performed_by_id
      WHERE o.customer_id = $1
      ORDER BY oa.created_at DESC
      LIMIT $2`, [id, limit]);

    return NextResponse.json(rows);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
