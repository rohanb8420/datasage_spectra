"use client";
import { useQuery } from "@tanstack/react-query";
import { dashboardApi } from "@/lib/api";
import { formatBDT, formatPct } from "@/lib/utils";
import { KPICard } from "@/components/dashboard/kpi-card";
import { AlertCard } from "@/components/dashboard/alert-card";
import { ChartCard } from "@/components/dashboard/chart-card";
import { CommodityTicker } from "@/components/dashboard/CommodityTicker";
import { NewsStrip } from "@/components/dashboard/NewsStrip";
import { Skeleton, KPISkeleton } from "@/components/ui/skeleton";
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip as ReTooltip,
  ResponsiveContainer, Cell, PieChart, Pie, Legend,
  LineChart, Line,
} from "recharts";
import {
  DollarSign, TrendingUp, ShoppingCart, AlertTriangle,
  CreditCard, Package, Activity, ArrowUpRight, Newspaper,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const CHART_COLORS = {
  primary: "#6366f1",
  secondary: "#22d3ee",
  success: "#34d399",
  warning: "#fbbf24",
  danger: "#f87171",
  muted: "#374151",
};

const SEGMENT_COLORS = ["#6366f1", "#22d3ee", "#34d399", "#fbbf24", "#f87171", "#a78bfa", "#fb923c"];
const VERTICAL_COLORS = ["#6366f1", "#22d3ee", "#34d399", "#fbbf24", "#f87171", "#a78bfa"];

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-bg-elevated border border-border rounded-lg p-3 shadow-elevated text-xs">
      <p className="text-muted-foreground mb-1.5 font-medium">{label}</p>
      {payload.map((p: any) => (
        <div key={p.name} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-text-secondary">{p.name}:</span>
          <span className="text-text-primary font-medium">{formatBDT(p.value, true)}</span>
        </div>
      ))}
    </div>
  );
}

function PctTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-bg-elevated border border-border rounded-lg p-3 shadow-elevated text-xs">
      <p className="text-muted-foreground mb-1.5 font-medium">{label}</p>
      {payload.map((p: any) => (
        <div key={p.name} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-text-secondary">{p.name}:</span>
          <span className="text-text-primary font-medium">{formatBDT(p.value, true)}</span>
        </div>
      ))}
    </div>
  );
}

export default function CommandCentrePage() {
  const { data: metrics, isLoading: metricsLoading } = useQuery({
    queryKey: ["dashboard-metrics"],
    queryFn: dashboardApi.metrics,
  });

  const { data: revenueChart, isLoading: chartLoading } = useQuery({
    queryKey: ["revenue-chart"],
    queryFn: () => dashboardApi.revenueChart(12),
  });

  const { data: funnel, isLoading: funnelLoading } = useQuery({
    queryKey: ["pipeline-funnel"],
    queryFn: dashboardApi.pipelineFunnel,
  });

  const { data: aging, isLoading: agingLoading } = useQuery({
    queryKey: ["receivables-aging"],
    queryFn: dashboardApi.receivablesAging,
  });

  const { data: alerts, isLoading: alertsLoading } = useQuery({
    queryKey: ["ai-alerts"],
    queryFn: dashboardApi.aiAlerts,
  });

  const { data: verticals, isLoading: verticalsLoading } = useQuery({
    queryKey: ["revenue-by-vertical"],
    queryFn: dashboardApi.revenueByVertical,
  });

  const { data: margins, isLoading: marginsLoading } = useQuery({
    queryKey: ["margin-by-family"],
    queryFn: dashboardApi.marginByFamily,
  });

  const { data: riskItems, isLoading: riskLoading } = useQuery({
    queryKey: ["procurement-risk"],
    queryFn: dashboardApi.procurementRisk,
  });

  const { data: topCustomers, isLoading: topCustLoading } = useQuery({
    queryKey: ["top-customers"],
    queryFn: dashboardApi.topCustomers,
  });

  const { data: yoyData, isLoading: yoyLoading } = useQuery({
    queryKey: ["yoy-revenue"],
    queryFn: dashboardApi.yoyRevenue,
  });

  const { data: segments, isLoading: segmentsLoading } = useQuery({
    queryKey: ["customer-segments"],
    queryFn: dashboardApi.customerSegments,
  });

  return (
    <div className="space-y-0">
      {/* Commodity ticker — full width, flush with layout */}
      <CommodityTicker />

      <div className="p-6 space-y-6 max-w-[1440px] mx-auto">
        {/* Page header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-text-primary">Command Centre</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              {new Date().toLocaleDateString("en-GB", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/reports">Export Report</Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/ai-analyst">
                <Activity className="h-3.5 w-3.5 mr-1.5" />
                Ask AI
              </Link>
            </Button>
          </div>
        </div>

        {/* News strip */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Newspaper className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Industry News</span>
          </div>
          <NewsStrip />
        </div>

        {/* KPI Grid */}
        {metricsLoading ? (
          <KPISkeleton />
        ) : metrics ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <KPICard
              title="Revenue This Month"
              value={formatBDT(metrics.revenue_this_month, true)}
              subtitle={`vs ${formatBDT(metrics.revenue_last_month, true)} last month`}
              trend={metrics.revenue_mom_pct}
              trendLabel="MoM"
              status={metrics.revenue_mom_pct >= 0 ? "success" : "warning"}
              icon={<DollarSign className="h-4 w-4" />}
            />
            <KPICard
              title="Gross Margin"
              value={formatPct(metrics.gross_margin_pct)}
              subtitle={formatBDT(metrics.gross_margin_bdt, true)}
              status={metrics.gross_margin_pct >= 25 ? "success" : metrics.gross_margin_pct >= 20 ? "neutral" : "warning"}
              icon={<TrendingUp className="h-4 w-4" />}
            />
            <KPICard
              title="Active Pipeline"
              value={formatBDT(metrics.active_pipeline_value, true)}
              subtitle={`Weighted: ${formatBDT(metrics.weighted_pipeline_value, true)}`}
              status="neutral"
              icon={<Activity className="h-4 w-4" />}
            />
            <KPICard
              title="Open Procurement"
              value={formatBDT(metrics.open_procurement_value, true)}
              subtitle="Across all stages"
              status="neutral"
              icon={<ShoppingCart className="h-4 w-4" />}
            />
            <KPICard
              title="Outstanding Receivables"
              value={formatBDT(metrics.outstanding_receivables, true)}
              subtitle={`Overdue: ${formatBDT(metrics.overdue_receivables, true)}`}
              status={metrics.overdue_receivables > 5000000 ? "error" : "warning"}
              icon={<CreditCard className="h-4 w-4" />}
            />
            <KPICard
              title="Late Purchase Orders"
              value={String(metrics.at_risk_pos)}
              subtitle="Overdue for delivery"
              status={metrics.at_risk_pos > 10 ? "error" : metrics.at_risk_pos > 0 ? "warning" : "success"}
              icon={<ShoppingCart className="h-4 w-4" />}
            />
            <KPICard
              title="At-Risk Tenders"
              value={String(metrics.at_risk_tenders)}
              subtitle="High risk opportunities"
              status={metrics.at_risk_tenders > 3 ? "error" : metrics.at_risk_tenders > 0 ? "warning" : "success"}
              icon={<AlertTriangle className="h-4 w-4" />}
            />
            <KPICard
              title="Demand vs Supply"
              value={formatPct(metrics.demand_vs_supply_pct)}
              subtitle="Fulfilment coverage"
              status={metrics.demand_vs_supply_pct >= 90 ? "success" : metrics.demand_vs_supply_pct >= 75 ? "warning" : "error"}
              icon={<Package className="h-4 w-4" />}
            />
          </div>
        ) : null}

        {/* Row 1: Revenue chart + Pipeline Funnel */}
        <div className="grid grid-cols-3 gap-4">
          <ChartCard
            title="Revenue & Gross Profit"
            subtitle="Last 12 months"
            loading={chartLoading}
            className="col-span-2"
            height={260}
          >
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={revenueChart} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={CHART_COLORS.primary} stopOpacity={0.25} />
                    <stop offset="95%" stopColor={CHART_COLORS.primary} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gpGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={CHART_COLORS.success} stopOpacity={0.2} />
                    <stop offset="95%" stopColor={CHART_COLORS.success} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis tickFormatter={(v) => formatBDT(v, true)} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={60} />
                <ReTooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke={CHART_COLORS.primary} fill="url(#revGrad)" strokeWidth={2} dot={false} />
                <Area type="monotone" dataKey="gross_profit" name="Gross Profit" stroke={CHART_COLORS.success} fill="url(#gpGrad)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Pipeline Funnel" subtitle="By stage" loading={funnelLoading} height={260}>
            <div className="space-y-1.5">
              {funnel?.map((item: any, i: number) => {
                const max = funnel[0]?.value || 1;
                const width = `${Math.max(8, (item.value / max) * 100)}%`;
                return (
                  <div key={item.stage} className="space-y-0.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-text-secondary truncate">{item.stage}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">{item.count}</span>
                        <span className="text-text-primary font-medium">{formatBDT(item.value, true)}</span>
                      </div>
                    </div>
                    <div className="h-1.5 bg-bg-overlay rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width, background: `hsl(${226 + i * 8}, 70%, ${58 - i * 4}%)` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </ChartCard>
        </div>

        {/* Row 2: YoY Revenue + Customer Segments + Receivables Aging */}
        <div className="grid grid-cols-3 gap-4">
          {/* YoY Revenue Comparison */}
          <ChartCard title="Revenue — Year on Year" subtitle="Current vs previous year" loading={yoyLoading} height={240}>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={yoyData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 9 }} tickLine={false} axisLine={false} />
                <YAxis tickFormatter={(v) => formatBDT(v, true)} tick={{ fontSize: 9 }} tickLine={false} axisLine={false} width={52} />
                <ReTooltip content={<PctTooltip />} />
                <Line type="monotone" dataKey="current_year" name="This Year" stroke={CHART_COLORS.primary} strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="last_year" name="Last Year" stroke={CHART_COLORS.muted} strokeWidth={1.5} strokeDasharray="4 2" dot={false} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Customer Segments Donut */}
          <ChartCard title="Revenue by Segment" subtitle="Last 12 months" loading={segmentsLoading} height={240}>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={segments} dataKey="revenue" nameKey="segment" cx="50%" cy="50%" outerRadius={78} innerRadius={44} strokeWidth={0}>
                  {segments?.map((_: any, i: number) => (
                    <Cell key={i} fill={SEGMENT_COLORS[i % SEGMENT_COLORS.length]} />
                  ))}
                </Pie>
                <ReTooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 9 }} />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Receivables Aging */}
          <ChartCard title="Receivables Aging" subtitle="Outstanding by bucket" loading={agingLoading} height={240}>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={aging} margin={{ top: 4, right: 4, bottom: 0, left: 0 }} barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="bucket" tick={{ fontSize: 9 }} tickLine={false} axisLine={false} />
                <YAxis tickFormatter={(v) => formatBDT(v, true)} tick={{ fontSize: 9 }} tickLine={false} axisLine={false} width={52} />
                <ReTooltip content={<CustomTooltip />} />
                <Bar dataKey="amount" name="Amount" radius={[3, 3, 0, 0]}>
                  {aging?.map((_: any, i: number) => (
                    <Cell key={i} fill={i === 0 ? CHART_COLORS.success : i === 1 ? CHART_COLORS.warning : i === 2 ? "#f97316" : "#ef4444"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        {/* Row 3: Top Customers + Revenue by Vertical + Margin by Family */}
        <div className="grid grid-cols-3 gap-4">
          {/* Top Customers horizontal bar */}
          <ChartCard title="Top 8 Customers" subtitle="Revenue last 12 months" loading={topCustLoading} height={260}>
            <div className="space-y-1.5 mt-1">
              {topCustomers?.slice(0, 8).map((c: any, i: number) => {
                const max = topCustomers[0]?.revenue || 1;
                const pct = Math.max(4, (c.revenue / max) * 100);
                return (
                  <div key={c.name} className="space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-text-secondary truncate max-w-[140px]">{c.short_name || c.name}</span>
                      <span className="text-xs font-medium text-text-primary">{formatBDT(c.revenue, true)}</span>
                    </div>
                    <div className="h-1.5 bg-bg-overlay rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          background: `hsl(${220 + i * 15}, 65%, ${55 - i * 3}%)`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </ChartCard>

          {/* Revenue by Vertical */}
          <ChartCard title="Revenue by Vertical" subtitle="All time" loading={verticalsLoading} height={260}>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={verticals} dataKey="revenue" nameKey="vertical" cx="50%" cy="50%" outerRadius={80} innerRadius={50} strokeWidth={0}>
                  {verticals?.map((_: any, i: number) => (
                    <Cell key={i} fill={VERTICAL_COLORS[i % VERTICAL_COLORS.length]} />
                  ))}
                </Pie>
                <ReTooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 9 }} />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Margin by Family */}
          <ChartCard title="Margin by Product Family" subtitle="Average gross margin %" loading={marginsLoading} height={260}>
            <div className="space-y-2 mt-1">
              {margins?.slice(0, 7).map((m: any) => (
                <div key={m.family} className="flex items-center gap-2">
                  <span className="text-xs text-text-secondary w-40 truncate">{m.family}</span>
                  <div className="flex-1 h-2 bg-bg-overlay rounded-full overflow-hidden">
                    <div
                      className="h-full bg-accent rounded-full"
                      style={{ width: `${Math.min(100, m.margin_pct)}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-text-primary w-10 text-right">{m.margin_pct}%</span>
                </div>
              ))}
            </div>
          </ChartCard>
        </div>

        {/* Bottom row: Alerts + Risk Table */}
        <div className="grid grid-cols-5 gap-4">
          <div className="col-span-2">
            <div className="bg-bg-surface border border-border rounded-lg overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <h3 className="text-sm font-medium text-text-primary">AI-Generated Alerts</h3>
                <Link href="/ai-analyst" className="text-xs text-accent hover:underline">Ask AI →</Link>
              </div>
              <div className="p-3 space-y-2">
                {alertsLoading ? (
                  Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-lg" />)
                ) : (
                  alerts?.map((alert: any, i: number) => (
                    <AlertCard key={i} alert={alert} index={i} />
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="col-span-3">
            <div className="bg-bg-surface border border-border rounded-lg overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <h3 className="text-sm font-medium text-text-primary">At-Risk Procurement</h3>
                <Link href="/procurement" className="text-xs text-accent hover:underline flex items-center gap-1">
                  View all <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      {["Reference", "Title", "Stage", "Risk", "Value", "Buyer"].map(h => (
                        <th key={h} className="px-4 py-2 text-left text-2xs font-medium text-muted-foreground uppercase tracking-wide">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {riskLoading ? (
                      Array.from({ length: 4 }).map((_, i) => (
                        <tr key={i} className="border-b border-border">
                          {Array.from({ length: 6 }).map((_, j) => (
                            <td key={j} className="px-4 py-2.5"><Skeleton className="h-3 w-20" /></td>
                          ))}
                        </tr>
                      ))
                    ) : (
                      riskItems?.map((item: any) => (
                        <tr key={item.requisition_id} className="border-b border-border last:border-0 hover:bg-bg-elevated transition-colors cursor-pointer">
                          <td className="px-4 py-2.5">
                            <Link href={`/procurement/${item.requisition_id}`} className="text-xs font-mono text-accent hover:underline">
                              {item.reference}
                            </Link>
                          </td>
                          <td className="px-4 py-2.5 max-w-[160px]">
                            <p className="text-xs text-text-primary truncate">{item.title}</p>
                          </td>
                          <td className="px-4 py-2.5">
                            <span className="text-xs text-muted-foreground capitalize">{item.stage.replace(/_/g, " ")}</span>
                          </td>
                          <td className="px-4 py-2.5">
                            <span className={`inline-flex px-1.5 py-0.5 rounded text-2xs font-medium ${
                              item.risk === "critical" ? "bg-red-500/10 text-red-400" :
                              item.risk === "high" ? "bg-orange-500/10 text-orange-400" :
                              "bg-yellow-500/10 text-yellow-400"
                            }`}>
                              {item.risk.toUpperCase()}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 font-medium text-xs text-text-primary">{formatBDT(item.value_bdt, true)}</td>
                          <td className="px-4 py-2.5 text-xs text-muted-foreground">{item.buyer_name}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
                {!riskLoading && riskItems?.length === 0 && (
                  <div className="py-12 text-center text-sm text-muted-foreground">No high-risk procurement items</div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
