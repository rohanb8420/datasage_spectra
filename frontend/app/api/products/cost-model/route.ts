import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const raw_materials = +body.raw_materials || 0;
    const imported_components = +body.imported_components || 0;
    const local_components = +body.local_components || 0;
    const exchange_rate = +body.exchange_rate || 110;
    const freight = +body.freight || 0;
    const customs_pct = +body.customs_pct || 5;
    const engineering_hours = +body.engineering_hours || 0;
    const hourly_rate = +body.hourly_rate || 2500;
    const labour = +body.labour || 0;
    const installation = +body.installation || 0;
    const testing_commissioning = +body.testing_commissioning || 0;
    const warranty_pct = +body.warranty_pct || 2;
    const financing_pct = +body.financing_pct || 1.5;
    const contingency_pct = +body.contingency_pct || 5;
    const target_margin_pct = +body.target_margin_pct || 25;

    const imported_bdt = imported_components * exchange_rate;
    const customs_amount = (imported_bdt + freight) * customs_pct / 100;
    const engineering_cost = engineering_hours * hourly_rate;

    const direct_cost = raw_materials + imported_bdt + local_components +
      freight + customs_amount + engineering_cost + labour + installation + testing_commissioning;

    const warranty = direct_cost * warranty_pct / 100;
    const financing = direct_cost * financing_pct / 100;
    const contingency = direct_cost * contingency_pct / 100;

    const total_cost = direct_cost + warranty + financing + contingency;
    const bid_price = target_margin_pct < 100 ? total_cost / (1 - target_margin_pct / 100) : total_cost;
    const gross_profit = bid_price - total_cost;
    const actual_margin = bid_price > 0 ? (gross_profit / bid_price) * 100 : 0;

    const r = (v: number) => Math.round(v * 100) / 100;

    return NextResponse.json({
      direct_cost: r(direct_cost), warranty: r(warranty), financing: r(financing),
      contingency: r(contingency), total_cost: r(total_cost),
      bid_price_base: r(bid_price), bid_price_best: r(bid_price * 1.05), bid_price_worst: r(bid_price * 0.95),
      gross_profit: r(gross_profit), gross_margin_pct: r(actual_margin),
      break_even_price: r(total_cost), working_capital_bdt: r(total_cost * 0.3),
      breakdown: {
        raw_materials, imported_components_bdt: r(imported_bdt), local_components,
        freight, customs: r(customs_amount), engineering: r(engineering_cost),
        labour, installation, testing_commissioning,
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
