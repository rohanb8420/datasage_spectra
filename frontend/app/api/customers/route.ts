import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const segment = sp.get("segment");
    const city = sp.get("city");
    const credit_status = sp.get("credit_status");
    const search = sp.get("search");
    const page = parseInt(sp.get("page") ?? "1");
    const page_size = parseInt(sp.get("page_size") ?? "25");

    const conditions: string[] = ["c.is_active = true"];
    const params: unknown[] = [];

    if (segment) { params.push(segment); conditions.push(`c.segment = $${params.length}`); }
    if (city) { params.push(city); conditions.push(`c.city = $${params.length}`); }
    if (credit_status) { params.push(credit_status); conditions.push(`c.credit_status = $${params.length}`); }
    if (search) { params.push(`%${search}%`); conditions.push(`c.name ILIKE $${params.length}`); }

    params.push(page_size);
    params.push((page - 1) * page_size);

    const rows = await sql<any>(`
      SELECT c.id, c.name, c.short_name, c.segment::text, c.city, c.credit_status::text,
             COALESCE(c.health_score,0)::float AS health_score,
             COALESCE(c.lifetime_revenue,0)::float AS lifetime_revenue,
             COALESCE(c.outstanding_balance,0)::float AS outstanding_balance,
             COALESCE(c.overdue_balance,0)::float AS overdue_balance,
             u.name AS relationship_owner_name
      FROM customers c
      LEFT JOIN users u ON u.id = c.relationship_owner_id
      WHERE ${conditions.join(" AND ")}
      ORDER BY c.lifetime_revenue DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    return NextResponse.json(rows);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
