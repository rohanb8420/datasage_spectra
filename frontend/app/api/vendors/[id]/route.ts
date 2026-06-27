import { NextRequest, NextResponse } from "next/server";
import { sqlOne, sql, pool } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = parseInt(params.id);

    const [v, contacts, certifications, recentPOs, countsR] = await Promise.all([
      sqlOne<any>(`
        SELECT id, name, short_name, category::text, country, city, address, phone, email, website,
               payment_terms_days,
               COALESCE(on_time_delivery_pct,0)::float AS on_time_delivery_pct,
               COALESCE(defect_rate_pct,0)::float AS defect_rate_pct,
               avg_lead_time_days,
               COALESCE(price_variance_pct,0)::float AS price_variance_pct,
               overall_risk::text,
               COALESCE(total_spend_ytd,0)::float AS total_spend_ytd,
               COALESCE(total_spend_lifetime,0)::float AS total_spend_lifetime,
               active_contracts, open_disputes, is_approved, notes
        FROM vendors WHERE id = $1`, [id]),
      sql<any>(`SELECT id, name, title, phone, email, is_primary FROM vendor_contacts WHERE vendor_id = $1`, [id]),
      sql<any>(`SELECT id, name, issuer, is_valid FROM vendor_certifications WHERE vendor_id = $1`, [id]),
      sql<any>(`
        SELECT id, po_number, status::text, issue_date,
               COALESCE(total_value_bdt,0)::float AS total_value_bdt, is_late
        FROM purchase_orders WHERE vendor_id = $1 ORDER BY issue_date DESC LIMIT 10`, [id]),
      pool.query(`
        SELECT COUNT(*)::int AS total,
               COUNT(CASE WHEN is_late THEN 1 END)::int AS late
        FROM purchase_orders WHERE vendor_id = $1`, [id]),
    ]);

    if (!v) return NextResponse.json({ error: "Not found" }, { status: 404 });

    return NextResponse.json({
      ...v,
      po_count: +countsR.rows[0].total,
      late_po_count: +countsR.rows[0].late,
      contacts,
      certifications,
      recent_purchase_orders: recentPOs.map((p: any) => ({
        ...p,
        issue_date: p.issue_date ? new Date(p.issue_date).toISOString().split("T")[0] : null,
      })),
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
