import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

async function buildBusinessContext(): Promise<string> {
  const [metrics, topCustomers, pipeline, riskItems, recentSales] = await Promise.all([
    sql<any>(`
      SELECT
        COALESCE((SELECT SUM(revenue_bdt) FROM sales_history WHERE period_month >= DATE_TRUNC('month', CURRENT_DATE)), 0)::float AS revenue_this_month,
        COALESCE((SELECT SUM(revenue_bdt) FROM sales_history WHERE period_month >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month') AND period_month < DATE_TRUNC('month', CURRENT_DATE)), 0)::float AS revenue_last_month,
        COALESCE((SELECT SUM(gross_profit_bdt) FROM sales_history WHERE period_month >= DATE_TRUNC('month', CURRENT_DATE)), 0)::float AS gp_this_month,
        COALESCE((SELECT SUM(value_bdt) FROM opportunities WHERE stage NOT IN ('won','lost','on_hold') AND is_active = true), 0)::float AS active_pipeline,
        COALESCE((SELECT SUM(value_bdt * win_probability / 100) FROM opportunities WHERE stage NOT IN ('won','lost') AND is_active = true), 0)::float AS weighted_pipeline,
        (SELECT COUNT(*) FROM opportunities WHERE risk = 'high' AND stage NOT IN ('won','lost') AND is_active = true)::int AS at_risk_tenders,
        COALESCE((SELECT SUM(outstanding_amount) FROM invoices WHERE status IN ('sent','partially_paid','overdue')), 0)::float AS outstanding_receivables,
        COALESCE((SELECT SUM(outstanding_amount) FROM invoices WHERE status = 'overdue'), 0)::float AS overdue_receivables,
        (SELECT COUNT(*) FROM purchase_orders WHERE is_late = true)::int AS late_pos`),
    sql<any>(`
      SELECT c.name, c.segment::text, COALESCE(SUM(sh.revenue_bdt),0)::float AS revenue,
        ROUND(COALESCE(AVG(sh.gross_margin_pct),0)::numeric,1)::float AS margin_pct
      FROM customers c LEFT JOIN sales_history sh ON sh.customer_id = c.id
        AND sh.period_month >= NOW() - INTERVAL '12 months'
      WHERE c.is_active = true GROUP BY c.id, c.name, c.segment ORDER BY revenue DESC LIMIT 5`),
    sql<any>(`
      SELECT stage::text, COUNT(*)::int AS count, COALESCE(SUM(value_bdt),0)::float AS value
      FROM opportunities WHERE is_active = true GROUP BY stage ORDER BY value DESC`),
    sql<any>(`
      SELECT r.reference, r.title, r.stage::text, r.risk::text, r.estimated_value_bdt::float, u.name AS buyer
      FROM requisitions r LEFT JOIN users u ON u.id = r.buyer_id
      WHERE r.risk IN ('high','critical') AND r.stage NOT IN ('closed','delivered') AND r.is_active = true
      LIMIT 5`),
    sql<any>(`
      SELECT TO_CHAR(period_month, 'Mon YYYY') AS month, SUM(revenue_bdt)::float AS revenue,
        ROUND(AVG(gross_margin_pct)::numeric,1)::float AS margin_pct
      FROM sales_history WHERE period_month >= NOW() - INTERVAL '6 months'
      GROUP BY period_month ORDER BY period_month`),
  ]);

  const m = metrics[0] || {};
  const marginPct = m.revenue_this_month > 0 ? ((m.gp_this_month / m.revenue_this_month) * 100).toFixed(1) : "0.0";

  const customerLines = topCustomers.map((c: any, i: number) =>
    `  ${i + 1}. ${c.name} (${c.segment}) — Revenue: ৳${(c.revenue / 1e7).toFixed(2)} Cr, Margin: ${c.margin_pct}%`
  ).join("\n");

  const pipelineLines = pipeline.map((p: any) =>
    `  • ${p.stage}: ${p.count} deals, ৳${(p.value / 1e7).toFixed(1)} Cr`
  ).join("\n");

  const riskLines = riskItems.length
    ? riskItems.map((r: any) =>
        `  • [${r.risk.toUpperCase()}] ${r.reference} — ${r.title} (${r.stage}) — ৳${(r.estimated_value_bdt / 1e5).toFixed(0)}L`
      ).join("\n")
    : "  No high-risk items currently";

  const salesTrend = recentSales.map((s: any) =>
    `  ${s.month}: ৳${(s.revenue / 1e7).toFixed(2)} Cr (${s.margin_pct}% margin)`
  ).join("\n");

  return `You are Datasage AI, a business intelligence assistant for a B2B medical and industrial gas company in Bangladesh. You have access to real-time business data.

CURRENT METRICS:
- Revenue this month: ৳${(m.revenue_this_month / 1e7).toFixed(2)} Cr | Last month: ৳${(m.revenue_last_month / 1e7).toFixed(2)} Cr
- Gross margin: ${marginPct}% (৳${(m.gp_this_month / 1e7).toFixed(2)} Cr)
- Active pipeline: ৳${(m.active_pipeline / 1e7).toFixed(1)} Cr | Weighted: ৳${(m.weighted_pipeline / 1e7).toFixed(1)} Cr
- Outstanding receivables: ৳${(m.outstanding_receivables / 1e7).toFixed(2)} Cr | Overdue: ৳${(m.overdue_receivables / 1e7).toFixed(2)} Cr
- At-risk tenders: ${m.at_risk_tenders} | Late POs: ${m.late_pos}

TOP 5 CUSTOMERS (last 12 months):
${customerLines}

PIPELINE BY STAGE:
${pipelineLines}

HIGH-RISK PROCUREMENT:
${riskLines}

REVENUE TREND (last 6 months):
${salesTrend}

COMPANY CONTEXT: Medical and industrial gas supplier in Bangladesh. Products: medical oxygen, nitrogen, nitrous oxide, argon, CO2, and industrial gases. Customers: hospitals, pharma companies, industrial clients. Verticals: Medical Gas, Industrial Gas, Medical Pipeline, ASU Projects, Engineering Services.

Answer concisely and professionally with specific numbers from the data above. Use bullet points where helpful. Keep responses under 250 words unless more detail is needed.`;
}

function generateFollowUps(message: string): string[] {
  const msg = message.toLowerCase();
  if (msg.includes("revenue") || msg.includes("sales")) {
    return ["Which product family has the highest margin?", "Who are our top 3 customers this quarter?", "What's our YoY growth?"];
  }
  if (msg.includes("customer") || msg.includes("receivable")) {
    return ["Which customers are most overdue?", "What's the average payment term by segment?", "Show pipeline by customer segment"];
  }
  if (msg.includes("vendor") || msg.includes("procurement")) {
    return ["Which vendors have the best on-time delivery?", "How many POs are late?", "What's our open procurement value?"];
  }
  if (msg.includes("margin") || msg.includes("profit")) {
    return ["How does this compare to last quarter?", "Which product has the lowest margin?", "What's driving margin pressure?"];
  }
  return ["What's our pipeline coverage ratio?", "Which deals are most at risk?", "Summarise this month's performance"];
}

export async function POST(req: NextRequest) {
  try {
    const { message, conversation_id } = await req.json();
    if (!message?.trim()) {
      return NextResponse.json({ error: "message required" }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        answer: "OpenAI API key not configured.",
        tools_used: [],
        follow_up_suggestions: [],
        conversation_id: conversation_id || crypto.randomUUID(),
      });
    }

    const systemPrompt = await buildBusinessContext();

    const openaiRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: message },
        ],
        temperature: 0.6,
        max_tokens: 600,
      }),
    });

    if (!openaiRes.ok) {
      const err = await openaiRes.text();
      throw new Error(`OpenAI ${openaiRes.status}: ${err}`);
    }

    const data = await openaiRes.json();
    const answer = data.choices?.[0]?.message?.content ?? "No response from AI.";

    return NextResponse.json({
      answer,
      tools_used: ["database_query", "openai_gpt4o_mini"],
      follow_up_suggestions: generateFollowUps(message),
      conversation_id: conversation_id || crypto.randomUUID(),
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
