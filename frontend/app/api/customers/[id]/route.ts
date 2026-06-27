import { NextRequest, NextResponse } from "next/server";
import { sqlOne, sql, pool } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = parseInt(params.id);

    const [c, contacts, sites, countsR] = await Promise.all([
      sqlOne<any>(`
        SELECT c.id, c.name, c.short_name, c.segment::text, c.industry, c.city, c.district,
               c.division, c.address, c.phone, c.email, c.website,
               COALESCE(c.credit_limit,0)::float AS credit_limit, c.credit_status::text,
               c.payment_terms_days,
               COALESCE(c.health_score,0)::float AS health_score,
               COALESCE(c.lifetime_revenue,0)::float AS lifetime_revenue,
               COALESCE(c.outstanding_balance,0)::float AS outstanding_balance,
               COALESCE(c.overdue_balance,0)::float AS overdue_balance,
               u.name AS relationship_owner_name, c.relationship_owner_id, c.notes
        FROM customers c
        LEFT JOIN users u ON u.id = c.relationship_owner_id
        WHERE c.id = $1`, [id]),
      sql<any>(`SELECT id, name, title, department, phone, email, is_primary FROM customer_contacts WHERE customer_id = $1`, [id]),
      sql<any>(`SELECT id, name, address, city, is_primary FROM customer_sites WHERE customer_id = $1`, [id]),
      pool.query(`
        SELECT
          COUNT(CASE WHEN stage NOT IN ('won','lost') THEN 1 END)::int AS active_opps,
          COUNT(CASE WHEN status = 'active' THEN 1 END)::int AS active_projects
        FROM (
          SELECT stage::text AS stage, NULL AS status FROM opportunities WHERE customer_id = $1
          UNION ALL
          SELECT NULL, status::text FROM projects WHERE customer_id = $1
        ) t`, [id]),
    ]);

    if (!c) return NextResponse.json({ error: "Not found" }, { status: 404 });

    return NextResponse.json({
      ...c,
      active_opportunities: +countsR.rows[0].active_opps,
      active_projects: +countsR.rows[0].active_projects,
      contacts, sites,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
