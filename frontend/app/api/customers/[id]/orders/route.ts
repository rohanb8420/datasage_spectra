import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = parseInt(params.id);
    const rows = await sql<any>(`
      SELECT id, invoice_number, status::text,
             issue_date, due_date,
             COALESCE(total_amount,0)::float AS total_amount,
             COALESCE(paid_amount,0)::float AS paid_amount,
             COALESCE(outstanding_amount,0)::float AS outstanding_amount,
             COALESCE(days_overdue,0)::int AS days_overdue
      FROM invoices
      WHERE customer_id = $1
      ORDER BY issue_date DESC
      LIMIT 50`, [id]);

    return NextResponse.json(rows.map((r) => ({
      ...r,
      issue_date: r.issue_date ? new Date(r.issue_date).toISOString().split("T")[0] : null,
      due_date: r.due_date ? new Date(r.due_date).toISOString().split("T")[0] : null,
    })));
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
