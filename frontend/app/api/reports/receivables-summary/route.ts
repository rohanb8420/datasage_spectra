import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

const ACTIVE = "('sent','partially_paid','overdue')";

export async function GET() {
  try {
    const [totR, aginR, debtorsR, overdueCountR] = await Promise.all([
      pool.query(`SELECT COALESCE(SUM(outstanding_amount),0)::float AS outstanding, COUNT(*)::int AS total FROM invoices WHERE status IN ${ACTIVE}`),
      pool.query(`
        SELECT
          COALESCE(SUM(CASE WHEN days_overdue <= 0 THEN outstanding_amount ELSE 0 END),0)::float AS current_030,
          COALESCE(SUM(CASE WHEN days_overdue > 0 AND days_overdue <= 90 THEN outstanding_amount ELSE 0 END),0)::float AS overdue_3190,
          COALESCE(SUM(CASE WHEN days_overdue > 90 THEN outstanding_amount ELSE 0 END),0)::float AS overdue_90plus
        FROM invoices WHERE status IN ${ACTIVE}`),
      pool.query(`
        SELECT c.id AS customer_id, c.name AS customer_name,
               SUM(i.outstanding_amount)::float AS total,
               SUM(CASE WHEN i.status = 'overdue' THEN i.outstanding_amount ELSE 0 END)::float AS overdue
        FROM invoices i JOIN customers c ON c.id = i.customer_id
        WHERE i.status IN ${ACTIVE}
        GROUP BY c.id, c.name ORDER BY total DESC LIMIT 8`),
      pool.query(`SELECT COUNT(DISTINCT customer_id)::int AS v FROM invoices WHERE status = 'overdue'`),
    ]);

    const tot = totR.rows[0];
    const ag = aginR.rows[0];

    return NextResponse.json({
      total_outstanding: +tot.outstanding,
      total_invoices: +tot.total,
      current_0_30: +ag.current_030,
      overdue_31_90: +ag.overdue_3190,
      overdue_90_plus: +ag.overdue_90plus,
      customers_with_overdue: +overdueCountR.rows[0].v,
      aging_breakdown: [
        { bucket: "Current (0-30d)", amount: +ag.current_030 },
        { bucket: "Overdue 31-90d", amount: +ag.overdue_3190 },
        { bucket: "Overdue 90d+", amount: +ag.overdue_90plus },
      ],
      top_debtors: debtorsR.rows.map((r: any) => ({
        customer_id: r.customer_id, customer_name: r.customer_name,
        total: +r.total || 0, overdue: +r.overdue || 0,
      })),
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
