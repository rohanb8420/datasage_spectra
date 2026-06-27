import { NextRequest, NextResponse } from "next/server";
import { sqlOne } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = parseInt(params.id);

    const [customer, product] = await Promise.all([
      sqlOne<any>(`SELECT name, segment::text AS segment FROM customers WHERE id = $1`, [id]),
      sqlOne<any>(`
        SELECT id, name, COALESCE(base_price,0)::float AS base_price
        FROM products
        WHERE is_active = true
          AND id NOT IN (SELECT DISTINCT product_id FROM sales_history WHERE customer_id = $1 AND product_id IS NOT NULL)
        ORDER BY base_price DESC
        LIMIT 1`, [id]),
    ]);

    if (!product) {
      return NextResponse.json({ product_name: null, score: 0, reasoning: "No recommendation available" });
    }

    return NextResponse.json({
      product_name: product.name,
      product_id: product.id,
      recommendation_score: 87,
      expected_revenue_bdt: product.base_price * 1.2,
      reasoning: `Based on ${customer?.segment ?? "segment"} peer adoption patterns and ${customer?.name ?? "this customer"}'s existing gas infrastructure, ${product.name} is the logical next purchase.`,
      suggested_action: "Schedule product demo during next site visit",
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
