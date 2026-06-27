import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET() {
  try {
    const rows = await sql<{ name: string; spend: string; po_count: string }>(`
      SELECT v.name, SUM(po.total_value_bdt)::float AS spend, COUNT(po.id)::int AS po_count
      FROM purchase_orders po
      JOIN vendors v ON v.id = po.vendor_id
      GROUP BY v.id, v.name
      ORDER BY spend DESC
      LIMIT 15`);

    return NextResponse.json(rows.map((r) => ({ vendor: r.name, spend: +r.spend || 0, po_count: +r.po_count })));
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
