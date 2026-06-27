import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function GET() {
  try {
    const [riskyCustomersR, latePOsR, stuckReqsR, atRiskR, currRevR, lastRevR] =
      await Promise.all([
        pool.query(`SELECT id, name, overdue_balance::float FROM customers WHERE overdue_balance > 500000 AND is_active = true ORDER BY overdue_balance DESC LIMIT 6`),
        pool.query(`SELECT COUNT(*)::int AS count, COALESCE(MAX(days_overdue),0)::int AS max_overdue FROM purchase_orders WHERE is_late = true`),
        pool.query(`SELECT COUNT(*)::int AS count FROM requisitions WHERE urgency IN ('urgent','critical') AND stage IN ('requisition_raised','sourcing','vendors_contacted')`),
        pool.query(`SELECT COUNT(*)::int AS count, COALESCE(SUM(value_bdt),0)::float AS total_val FROM opportunities WHERE risk = 'high' AND tender_deadline IS NOT NULL AND tender_deadline <= CURRENT_DATE + INTERVAL '14 days' AND stage NOT IN ('won','lost')`),
        pool.query(`SELECT COALESCE(SUM(revenue_bdt),0)::float AS v FROM sales_history WHERE period_month >= DATE_TRUNC('month', CURRENT_DATE)`),
        pool.query(`SELECT COALESCE(SUM(revenue_bdt),0)::float AS v FROM sales_history WHERE period_month >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month') AND period_month < DATE_TRUNC('month', CURRENT_DATE)`),
      ]);

    const alerts: any[] = [];
    const riskyCustomers = riskyCustomersR.rows;

    if (riskyCustomers.length > 0) {
      const ids = riskyCustomers.map((c: any) => c.id);
      const activeOppsR = await pool.query(
        `SELECT COUNT(*)::int AS count FROM opportunities WHERE customer_id = ANY($1) AND stage NOT IN ('won','lost')`,
        [ids]
      );
      const totalOverdue = riskyCustomers.reduce((s: number, c: any) => s + +c.overdue_balance, 0);
      const names = riskyCustomers.slice(0, 3).map((c: any) => c.name.split(" ")[0]).join(", ");
      alerts.push({
        type: "receivables", severity: "high",
        title: `${riskyCustomers.length} customers with overdue balances have active pipeline`,
        description: `${names} and others have combined overdue exposure of ৳ ${(totalOverdue / 10000000).toFixed(2)} Cr with ${+activeOppsR.rows[0].count} active opportunities in pipeline.`,
        action: "Review credit hold policy before submitting bids for these accounts",
      });
    }

    const latePO = latePOsR.rows[0];
    if (+latePO.count > 0) {
      alerts.push({
        type: "procurement",
        severity: +latePO.count > 10 ? "high" : "medium",
        title: `${latePO.count} purchase orders are overdue for delivery`,
        description: `Longest delay is ${latePO.max_overdue} days. Late deliveries may impact active project timelines and customer commitments.`,
        action: "Expedite critical POs with vendor contacts and escalate if needed",
      });
    }

    if (+stuckReqsR.rows[0].count > 0) {
      alerts.push({
        type: "procurement", severity: "medium",
        title: `${stuckReqsR.rows[0].count} urgent requisitions still in early sourcing stages`,
        description: "Urgent and critical requisitions are stuck before RFQ stage. Risk of delays to project deliveries.",
        action: "Assign priority buyers and expedite vendor contact",
      });
    }

    const atRisk = atRiskR.rows[0];
    if (+atRisk.count > 0) {
      alerts.push({
        type: "sales", severity: "high",
        title: `${atRisk.count} high-risk tenders deadline within 14 days`,
        description: `Total at-risk pipeline value: ৳ ${(+atRisk.total_val / 10000000).toFixed(2)} Cr. These opportunities need immediate sales action.`,
        action: "Sales head to review bid strategy and allocate resources",
      });
    }

    const currRev = +currRevR.rows[0].v;
    const lastRev = +lastRevR.rows[0].v || 1;
    const momPct = ((currRev - lastRev) / lastRev) * 100;
    if (Math.abs(momPct) > 5) {
      alerts.push({
        type: "margin",
        severity: Math.abs(momPct) < 15 ? "medium" : "high",
        title: `Revenue ${momPct > 0 ? "up" : "down"} ${Math.abs(momPct).toFixed(1)}% vs last month`,
        description: `Current month revenue: ৳ ${(currRev / 10000000).toFixed(2)} Cr vs ৳ ${(lastRev / 10000000).toFixed(2)} Cr last month. ${momPct > 0 ? "Growth momentum strong." : "Check pipeline coverage and conversion rates."}`,
        action: momPct < 0 ? "Review sales pipeline and confirm committed deals for this month" : "Maintain momentum — ensure fulfilment capacity is adequate",
      });
    }

    if (alerts.length === 0) {
      alerts.push({
        type: "success", severity: "low",
        title: "All systems operating normally",
        description: "No critical alerts at this time. Pipeline coverage is healthy and procurement is on track.",
        action: "Review weekly KPIs in Command Centre",
      });
    }

    return NextResponse.json(alerts.slice(0, 5));
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
