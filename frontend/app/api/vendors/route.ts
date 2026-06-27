import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const category = sp.get("category");
    const risk = sp.get("risk");
    const search = sp.get("search");
    const page = parseInt(sp.get("page") ?? "1");
    const page_size = parseInt(sp.get("page_size") ?? "25");

    const conditions: string[] = ["v.is_active = true"];
    const params: unknown[] = [];

    if (category) { params.push(category); conditions.push(`v.category = $${params.length}`); }
    if (risk) { params.push(risk); conditions.push(`v.overall_risk = $${params.length}`); }
    if (search) { params.push(`%${search}%`); conditions.push(`v.name ILIKE $${params.length}`); }

    params.push(page_size);
    params.push((page - 1) * page_size);

    const rows = await sql<any>(`
      SELECT v.id, v.name, v.short_name, v.category::text, v.country, v.city,
             v.overall_risk::text,
             COALESCE(v.on_time_delivery_pct,0)::float AS on_time_delivery_pct,
             COALESCE(v.defect_rate_pct,0)::float AS defect_rate_pct,
             v.avg_lead_time_days,
             COALESCE(v.total_spend_ytd,0)::float AS total_spend_ytd,
             v.is_approved, v.active_contracts
      FROM vendors v
      WHERE ${conditions.join(" AND ")}
      ORDER BY v.total_spend_ytd DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    return NextResponse.json(rows);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
