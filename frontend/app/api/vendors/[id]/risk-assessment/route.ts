import { NextRequest, NextResponse } from "next/server";
import { sqlOne } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = parseInt(params.id);
    const v = await sqlOne<any>(`
      SELECT id, name, overall_risk::text,
             COALESCE(on_time_delivery_pct,0)::float AS on_time_delivery_pct,
             COALESCE(defect_rate_pct,0)::float AS defect_rate_pct,
             COALESCE(price_variance_pct,0)::float AS price_variance_pct,
             COALESCE(open_disputes,0) AS open_disputes
      FROM vendors WHERE id = $1`, [id]);

    if (!v) return NextResponse.json({ error: "Not found" }, { status: 404 });

    return NextResponse.json({
      vendor_id: id,
      vendor_name: v.name,
      overall_risk: v.overall_risk,
      risk_factors: [
        { factor: "On-Time Delivery", score: v.on_time_delivery_pct, threshold: 90, status: v.on_time_delivery_pct >= 90 ? "ok" : "warning" },
        { factor: "Defect Rate", score: v.defect_rate_pct, threshold: 3, status: v.defect_rate_pct <= 3 ? "ok" : "warning" },
        { factor: "Price Variance", score: v.price_variance_pct, threshold: 5, status: v.price_variance_pct <= 5 ? "ok" : "warning" },
        { factor: "Open Disputes", score: v.open_disputes, threshold: 0, status: !v.open_disputes ? "ok" : "critical" },
      ],
      single_source_items: 0,
      recommendation: v.overall_risk === "medium"
        ? "Continue monitoring on-time delivery performance. Diversify sourcing for critical components."
        : "Vendor performance is within acceptable thresholds.",
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
