import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET() {
  try {
    const rows = await sql<any>(`
      SELECT stage::text, project_type, COUNT(*)::int AS count,
             COALESCE(SUM(value_bdt),0)::float AS value
      FROM opportunities
      WHERE stage IN ('won','lost')
      GROUP BY stage, project_type`);

    return NextResponse.json(rows.map((r) => ({
      stage: r.stage, project_type: r.project_type || "Other",
      count: +r.count, value: +r.value || 0,
    })));
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
