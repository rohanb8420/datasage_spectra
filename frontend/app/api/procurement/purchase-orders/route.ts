import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const status = sp.get("status");
    const vendor_id = sp.get("vendor_id");
    const is_late = sp.get("is_late");
    const page = parseInt(sp.get("page") ?? "1");
    const page_size = parseInt(sp.get("page_size") ?? "20");

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (status) { params.push(status); conditions.push(`po.status = $${params.length}`); }
    if (vendor_id) { params.push(parseInt(vendor_id)); conditions.push(`po.vendor_id = $${params.length}`); }
    if (is_late !== null && is_late !== undefined && is_late !== "") {
      params.push(is_late === "true"); conditions.push(`po.is_late = $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    params.push(page_size);
    params.push((page - 1) * page_size);

    const rows = await sql<any>(`
      SELECT po.id, po.po_number, v.name AS vendor_name, po.vendor_id,
             po.status::text, po.issue_date, po.expected_delivery_date,
             COALESCE(po.total_value_bdt,0)::float AS total_value_bdt,
             COALESCE(po.paid_amount,0)::float AS paid_amount,
             po.is_late, po.days_overdue
      FROM purchase_orders po
      LEFT JOIN vendors v ON v.id = po.vendor_id
      ${where}
      ORDER BY po.issue_date DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    return NextResponse.json(
      rows.map((r) => ({
        id: r.id, po_number: r.po_number, vendor_name: r.vendor_name, vendor_id: r.vendor_id,
        status: r.status,
        issue_date: r.issue_date ? new Date(r.issue_date).toISOString().split("T")[0] : null,
        expected_delivery_date: r.expected_delivery_date ? new Date(r.expected_delivery_date).toISOString().split("T")[0] : null,
        total_value_bdt: +r.total_value_bdt, paid_amount: +r.paid_amount,
        is_late: r.is_late, days_overdue: r.days_overdue,
      }))
    );
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
