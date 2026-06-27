import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const stage = sp.get("stage");
    const risk = sp.get("risk");
    const buyer_id = sp.get("buyer_id");
    const search = sp.get("search");
    const page = parseInt(sp.get("page") ?? "1");
    const page_size = parseInt(sp.get("page_size") ?? "20");

    const conditions: string[] = ["r.is_active = true"];
    const params: unknown[] = [];

    if (stage) { params.push(stage); conditions.push(`r.stage = $${params.length}`); }
    if (risk) { params.push(risk); conditions.push(`r.risk = $${params.length}`); }
    if (buyer_id) { params.push(parseInt(buyer_id)); conditions.push(`r.buyer_id = $${params.length}`); }
    if (search) { params.push(`%${search}%`); conditions.push(`r.title ILIKE $${params.length}`); }

    params.push(page_size);
    params.push((page - 1) * page_size);

    const rows = await sql<any>(`
      SELECT r.id, r.reference, r.title, r.item_category, r.stage::text,
             r.required_by_date, COALESCE(r.estimated_value_bdt,0)::float AS estimated_value_bdt,
             r.quotation_count, r.risk::text, r.urgency::text,
             r.approval_status::text, r.created_at,
             u.name AS buyer_name, r.buyer_id,
             c.name AS customer_name,
             p.name AS project_name
      FROM requisitions r
      LEFT JOIN users u ON u.id = r.buyer_id
      LEFT JOIN customers c ON c.id = r.customer_id
      LEFT JOIN projects p ON p.id = r.project_id
      WHERE ${conditions.join(" AND ")}
      ORDER BY r.created_at DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    return NextResponse.json(
      rows.map((r) => ({
        id: r.id, reference: r.reference, title: r.title,
        item_category: r.item_category, customer_name: r.customer_name,
        project_name: r.project_name, stage: r.stage,
        required_by_date: r.required_by_date,
        estimated_value_bdt: r.estimated_value_bdt,
        buyer_name: r.buyer_name, buyer_id: r.buyer_id,
        quotation_count: r.quotation_count ?? 0,
        risk: r.risk, urgency: r.urgency,
        approval_status: r.approval_status,
        created_at: r.created_at,
      }))
    );
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
