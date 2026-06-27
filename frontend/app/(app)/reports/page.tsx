"use client";
import { useQuery } from "@tanstack/react-query";
import { reportsApi } from "@/lib/api";
import { formatBDT, formatPct, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { ArrowUpRight, FileText, DollarSign, Users, TrendingUp, AlertCircle } from "lucide-react";

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-bg-overlay border border-border rounded-lg p-3 text-xs shadow-xl">
      <p className="font-medium text-text-primary mb-1">{label}</p>
      {payload.map((p: any) => (
        <div key={p.name} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-text-secondary">{p.name}: </span>
          <span className="font-medium text-text-primary">{formatBDT(p.value, true)}</span>
        </div>
      ))}
    </div>
  );
}

function SectionHeader({ icon: Icon, title, subtitle }: { icon: any; title: string; subtitle?: string }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center">
        <Icon className="h-4 w-4 text-accent" />
      </div>
      <div>
        <h2 className="text-sm font-semibold text-text-primary">{title}</h2>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </div>
    </div>
  );
}

export default function ReportsPage() {
  const { data: receivables, isLoading: rxLoading } = useQuery({
    queryKey: ["reports-receivables"],
    queryFn: () => reportsApi.receivablesSummary(),
  });

  const { data: topCustomers, isLoading: custLoading } = useQuery({
    queryKey: ["reports-top-customers"],
    queryFn: () => reportsApi.topCustomers({ top_n: 10 }),
  });

  const rx: any = receivables || {};
  const customers: any[] = (topCustomers as any[]) || [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-text-primary">Reports</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Business intelligence reports and analytics</p>
        </div>
        <Button size="sm" variant="outline">
          <ArrowUpRight className="h-3.5 w-3.5 mr-1.5" />
          Export All
        </Button>
      </div>

      {/* Receivables Summary */}
      <div className="bg-bg-surface border border-border rounded-lg p-5">
        <SectionHeader icon={DollarSign} title="Receivables Summary" subtitle="Outstanding customer balances by aging bucket" />
        {rxLoading ? (
          <div className="grid grid-cols-4 gap-3"><Skeleton className="h-24 col-span-1" /><Skeleton className="h-24 col-span-1" /><Skeleton className="h-24 col-span-1" /><Skeleton className="h-24 col-span-1" /></div>
        ) : (
          <>
            <div className="grid grid-cols-4 gap-3 mb-5">
              {[
                { label: "Total Outstanding", value: formatBDT(rx.total_outstanding, true), sub: `${rx.total_invoices} invoices`, color: "text-text-primary" },
                { label: "Current (0-30d)", value: formatBDT(rx.current_0_30, true), sub: `${formatPct((rx.current_0_30 / rx.total_outstanding) * 100)} of total`, color: "text-emerald-400" },
                { label: "Overdue 31-90d", value: formatBDT(rx.overdue_31_90, true), sub: "Needs follow-up", color: "text-yellow-400" },
                { label: "Overdue 90d+", value: formatBDT(rx.overdue_90_plus, true), sub: "Critical action", color: "text-red-400", alert: true },
              ].map(({ label, value, sub, color, alert }) => (
                <div key={label} className={cn("p-4 rounded-lg border bg-bg-elevated", alert && rx.overdue_90_plus > 0 ? "border-red-500/30" : "border-border")}>
                  <p className="text-2xs text-muted-foreground mb-1">{label}</p>
                  <p className={cn("text-xl font-bold", color)}>{value}</p>
                  <p className="text-2xs text-muted-foreground mt-1">{sub}</p>
                </div>
              ))}
            </div>

            {rx.aging_breakdown && (
              <div className="grid grid-cols-2 gap-4">
                {/* Aging bar */}
                <div>
                  <p className="text-xs text-muted-foreground mb-3">Aging Breakdown</p>
                  <div className="space-y-2.5">
                    {rx.aging_breakdown?.map((a: any) => {
                      const pct = rx.total_outstanding > 0 ? (a.amount / rx.total_outstanding) * 100 : 0;
                      return (
                        <div key={a.bucket} className="flex items-center gap-3">
                          <span className="text-xs text-text-secondary w-24 shrink-0">{a.bucket}</span>
                          <div className="flex-1 h-2 bg-bg-overlay rounded-full overflow-hidden">
                            <div className={cn("h-full rounded-full", a.bucket.includes("90+") ? "bg-red-500" : a.bucket.includes("31") ? "bg-yellow-500" : "bg-emerald-500")}
                              style={{ width: `${Math.min(100, pct)}%` }} />
                          </div>
                          <span className="text-xs font-medium text-text-primary w-20 text-right">{formatBDT(a.amount, true)}</span>
                          <span className="text-2xs text-muted-foreground w-10 text-right">{pct.toFixed(1)}%</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                {/* Top debtors */}
                {rx.top_debtors && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-3">Top Debtors</p>
                    <div className="space-y-1.5">
                      {rx.top_debtors.map((d: any) => (
                        <div key={d.customer_id} className="flex items-center justify-between p-2 rounded-lg bg-bg-elevated">
                          <div>
                            <p className="text-xs font-medium text-text-primary">{d.customer_name}</p>
                            {d.overdue > 0 && <p className="text-2xs text-red-400">{formatBDT(d.overdue, true)} overdue</p>}
                          </div>
                          <p className="text-xs font-semibold text-text-primary">{formatBDT(d.total, true)}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Top Customers by Revenue */}
      <div className="bg-bg-surface border border-border rounded-lg p-5">
        <SectionHeader icon={Users} title="Top Customers by Revenue" subtitle="YTD revenue, margin and relationship health" />
        {custLoading ? (
          <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
        ) : (
          <div className="grid grid-cols-5 gap-6">
            <div className="col-span-2">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={customers.slice(0, 8)} layout="vertical" barSize={16}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={v => formatBDT(v, true)} />
                  <YAxis type="category" dataKey="customer_name" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} width={90} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="revenue_ytd" name="Revenue YTD" fill="hsl(var(--accent))" radius={[0, 3, 3, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="col-span-3">
              <table className="w-full">
                <thead className="border-b border-border">
                  <tr>{["Rank", "Customer", "Segment", "Revenue YTD", "Margin%", "Health", "Overdue"].map(h => (
                    <th key={h} className="pb-2.5 pr-4 text-left text-2xs font-medium text-muted-foreground uppercase tracking-wide">{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {customers.map((c, i) => (
                    <tr key={c.customer_id} className="border-b border-border last:border-0">
                      <td className="py-2.5 pr-4 text-xs text-muted-foreground font-mono">#{i + 1}</td>
                      <td className="py-2.5 pr-4 text-xs font-medium text-text-primary max-w-[120px] truncate">{c.customer_name}</td>
                      <td className="py-2.5 pr-4"><Badge variant="neutral" size="sm">{c.segment}</Badge></td>
                      <td className="py-2.5 pr-4 text-xs font-medium text-text-primary">{formatBDT(c.revenue_ytd, true)}</td>
                      <td className="py-2.5 pr-4">
                        <span className={cn("text-xs font-medium", c.margin_pct >= 30 ? "text-emerald-400" : c.margin_pct >= 20 ? "text-yellow-400" : "text-red-400")}>
                          {c.margin_pct?.toFixed(1)}%
                        </span>
                      </td>
                      <td className="py-2.5 pr-4">
                        <div className="w-12 h-1.5 bg-bg-overlay rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${c.health_score}%`, background: c.health_score >= 80 ? "#34d399" : c.health_score >= 60 ? "#fbbf24" : "#f87171" }} />
                        </div>
                      </td>
                      <td className="py-2.5">
                        <span className={cn("text-xs", c.overdue_balance > 0 ? "text-red-400 font-medium" : "text-muted-foreground")}>
                          {c.overdue_balance > 0 ? formatBDT(c.overdue_balance, true) : "—"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ERP Integration Quick Status */}
      <div className="bg-bg-surface border border-border rounded-lg p-5">
        <SectionHeader icon={FileText} title="ERP Integration Status" subtitle="Live sync status with external systems" />
        <div className="grid grid-cols-3 gap-3">
          {[
            { system: "SAP Finance", status: "synced", last_sync: "2 min ago", records: 1420 },
            { system: "Oracle Supply", status: "synced", last_sync: "8 min ago", records: 876 },
            { system: "Tally Accounts", status: "warning", last_sync: "4 hr ago", records: 340 },
            { system: "CRM Salesforce", status: "synced", last_sync: "15 min ago", records: 2100 },
            { system: "Customs Portal", status: "error", last_sync: "22 hr ago", records: 0 },
            { system: "Bangladesh Bank", status: "synced", last_sync: "1 hr ago", records: 180 },
          ].map(({ system, status, last_sync, records }) => (
            <div key={system} className="p-3 rounded-lg border border-border bg-bg-elevated flex items-center gap-3">
              <div className={cn("w-2 h-2 rounded-full shrink-0", status === "synced" ? "bg-emerald-400" : status === "warning" ? "bg-yellow-400" : "bg-red-400")} />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-text-primary">{system}</p>
                <p className="text-2xs text-muted-foreground">Last sync: {last_sync} · {records} records</p>
              </div>
              <Badge variant={status === "synced" ? "success" : status === "warning" ? "warning" : "error"} size="sm">
                {status}
              </Badge>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
