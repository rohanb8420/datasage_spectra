import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const stage = sp.get("stage");
    const owner_id = sp.get("owner_id");
    const customer_id = sp.get("customer_id");
    const risk = sp.get("risk");
    const search = sp.get("search");
    const page = parseInt(sp.get("page") ?? "1");
    const page_size = parseInt(sp.get("page_size") ?? "25");

    const conditions: string[] = ["o.is_active = true"];
    const params: unknown[] = [];

    if (stage) { params.push(stage); conditions.push(`o.stage = $${params.length}`); }
    if (owner_id) { params.push(parseInt(owner_id)); conditions.push(`o.owner_id = $${params.length}`); }
    if (customer_id) { params.push(parseInt(customer_id)); conditions.push(`o.customer_id = $${params.length}`); }
    if (risk) { params.push(risk); conditions.push(`o.risk = $${params.length}`); }
    if (search) { params.push(`%${search}%`); conditions.push(`o.title ILIKE $${params.length}`); }

    params.push(page_size);
    params.push((page - 1) * page_size);

    const rows = await sql<any>(`
      SELECT o.id, o.reference, o.title, o.customer_id, c.name AS customer_name,
             p.name AS product_name, o.project_type, o.stage::text,
             COALESCE(o.value_bdt,0)::float AS value_bdt,
             COALESCE(o.expected_margin_pct,0)::float AS expected_margin_pct,
             COALESCE(o.win_probability,0)::float AS win_probability,
             o.expected_close_date, o.tender_deadline,
             o.owner_id, u.name AS owner_name, o.risk::text, o.days_in_stage, o.notes
      FROM opportunities o
      LEFT JOIN customers c ON c.id = o.customer_id
      LEFT JOIN products p ON p.id = o.product_id
      LEFT JOIN users u ON u.id = o.owner_id
      WHERE ${conditions.join(" AND ")}
      ORDER BY o.created_at DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    return NextResponse.json(rows.map((o) => ({
      id: o.id, reference: o.reference, title: o.title,
      customer_id: o.customer_id, customer_name: o.customer_name,
      product_name: o.product_name, project_type: o.project_type,
      stage: o.stage, value_bdt: o.value_bdt, expected_margin_pct: o.expected_margin_pct,
      win_probability: o.win_probability,
      expected_close_date: o.expected_close_date ? new Date(o.expected_close_date).toISOString().split("T")[0] : null,
      tender_deadline: o.tender_deadline ? new Date(o.tender_deadline).toISOString().split("T")[0] : null,
      owner_id: o.owner_id, owner_name: o.owner_name,
      risk: o.risk, days_in_stage: o.days_in_stage ?? 0, notes: o.notes,
    })));
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
