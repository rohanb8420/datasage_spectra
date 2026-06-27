import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET() {
  try {
    const rows = await sql<{ item_category: string; value: string; count: string }>(`
      SELECT item_category, SUM(estimated_value_bdt)::float AS value, COUNT(*)::int AS count
      FROM requisitions
      GROUP BY item_category
      ORDER BY value DESC`);

    return NextResponse.json(rows.map((r) => ({ category: r.item_category || "Other", value: +r.value || 0, count: +r.count })));
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
