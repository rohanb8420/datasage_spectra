"use client";
import { useQuery } from "@tanstack/react-query";
import { vendorsApi } from "@/lib/api";
import { formatBDT, formatDate, cn } from "@/lib/utils";
import { useParams } from "next/navigation";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge, RiskBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft, CheckCircle, XCircle, AlertTriangle, Phone, Mail,
  Globe, MapPin, Package, ShieldCheck, FileText, BrainCircuit,
} from "lucide-react";
import Link from "next/link";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from "recharts";

const RISK_COLORS: Record<string, string> = {
  low: "#34d399",
  medium: "#fbbf24",
  high: "#f87171",
  critical: "#ef4444",
};

export default function VendorProfilePage() {
  const { id } = useParams();
  const vendorId = Number(id);

  const { data: vendor, isLoading } = useQuery({
    queryKey: ["vendor", vendorId],
    queryFn: () => vendorsApi.get(vendorId),
    enabled: !!vendorId,
  });

  const { data: risk, isLoading: riskLoading } = useQuery({
    queryKey: ["vendor-risk", vendorId],
    queryFn: () => vendorsApi.risk(vendorId),
    enabled: !!vendorId,
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-32 rounded-lg" />
        <Skeleton className="h-96 rounded-lg" />
      </div>
    );
  }

  if (!vendor) return null;

  const pos = vendor.recent_purchase_orders || [];

  const performanceMetrics = [
    { label: "On-Time Delivery", value: vendor.on_time_delivery_pct, unit: "%", target: 90, inverse: false },
    { label: "Defect Rate", value: vendor.defect_rate_pct, unit: "%", target: 3, inverse: true },
    { label: "Price Variance", value: vendor.price_variance_pct, unit: "%", target: 5, inverse: true },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 pt-4 pb-0 border-b border-border">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <Link href="/vendors">
              <Button size="icon" variant="ghost" className="h-7 w-7 mr-1">
                <ArrowLeft className="h-3.5 w-3.5" />
              </Button>
            </Link>
            <div className="w-10 h-10 rounded-lg bg-bg-elevated border border-border flex items-center justify-center shrink-0">
              <Package className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-text-primary">{vendor.name}</h1>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs text-muted-foreground">{vendor.category?.replace(/_/g, " ")}</span>
                {vendor.country && <span className="text-xs text-muted-foreground">· {vendor.city}, {vendor.country}</span>}
                <RiskBadge risk={vendor.overall_risk} />
                {vendor.is_approved ? (
                  <span className="inline-flex items-center gap-1 text-2xs font-medium text-emerald-400">
                    <CheckCircle className="h-3 w-3" />Approved
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-2xs font-medium text-yellow-400">
                    <XCircle className="h-3 w-3" />Not Approved
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" asChild>
              <Link href={`/ai-analyst?q=Analyse vendor performance for ${encodeURIComponent(vendor.name)}`}>
                <BrainCircuit className="h-3.5 w-3.5 mr-1.5" />AI Insights
              </Link>
            </Button>
          </div>
        </div>

        {/* KPI strip */}
        <div className="grid grid-cols-7 gap-px bg-border rounded-t-lg overflow-hidden mb-0">
          {[
            { label: "YTD Spend", value: formatBDT(vendor.total_spend_ytd, true) },
            { label: "Lifetime Spend", value: formatBDT(vendor.total_spend_lifetime, true) },
            { label: "Active Contracts", value: String(vendor.active_contracts ?? 0) },
            { label: "Total POs", value: String(vendor.po_count ?? 0) },
            { label: "Late POs", value: String(vendor.late_po_count ?? 0), color: (vendor.late_po_count ?? 0) > 0 ? "text-red-400" : "" },
            { label: "On-Time Delivery", value: `${vendor.on_time_delivery_pct?.toFixed(1)}%`, color: vendor.on_time_delivery_pct >= 90 ? "text-emerald-400" : "text-yellow-400" },
            { label: "Defect Rate", value: `${vendor.defect_rate_pct?.toFixed(1)}%`, color: vendor.defect_rate_pct <= 3 ? "text-emerald-400" : "text-red-400" },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-bg-surface px-4 py-3 text-center">
              <p className="text-2xs text-muted-foreground">{label}</p>
              <p className={cn("text-sm font-semibold mt-0.5", color || "text-text-primary")}>{value}</p>
            </div>
          ))}
        </div>

        <Tabs defaultValue="overview">
          <TabsList className="mt-0">
            {["overview", "purchase-orders", "risk", "contacts"].map(t => (
              <TabsTrigger key={t} value={t}>
                {t === "purchase-orders" ? "Purchase Orders" : t === "risk" ? "Risk Assessment" : t.charAt(0).toUpperCase() + t.slice(1)}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* OVERVIEW */}
          <TabsContent value="overview" className="pt-4 pb-6">
            <div className="grid grid-cols-3 gap-4">
              {/* Left: Info + Certifications */}
              <div className="col-span-1 space-y-4">
                <div className="bg-bg-surface border border-border rounded-lg p-4 space-y-3">
                  <p className="text-xs font-medium text-text-primary">Vendor Details</p>
                  {[
                    ["Payment Terms", `Net ${vendor.payment_terms_days ?? "—"} days`],
                    ["Lead Time", `${vendor.avg_lead_time_days ?? "—"} days`],
                    ["Open Disputes", String(vendor.open_disputes ?? 0)],
                  ].map(([label, val]) => (
                    <div key={label}>
                      <p className="text-2xs text-muted-foreground">{label}</p>
                      <p className="text-xs font-medium text-text-primary mt-0.5">{val}</p>
                    </div>
                  ))}
                  <div className="pt-1 space-y-1.5">
                    {vendor.phone && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Phone className="h-3.5 w-3.5 shrink-0" />{vendor.phone}
                      </div>
                    )}
                    {vendor.email && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Mail className="h-3.5 w-3.5 shrink-0" />{vendor.email}
                      </div>
                    )}
                    {vendor.website && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Globe className="h-3.5 w-3.5 shrink-0" />{vendor.website}
                      </div>
                    )}
                    {vendor.address && (
                      <div className="flex items-start gap-2 text-xs text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5" />{vendor.address}
                      </div>
                    )}
                  </div>
                </div>

                {/* Certifications */}
                {vendor.certifications?.length > 0 && (
                  <div className="bg-bg-surface border border-border rounded-lg p-4">
                    <div className="flex items-center gap-1.5 mb-3">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                      <p className="text-xs font-medium text-text-primary">Certifications</p>
                    </div>
                    <div className="space-y-2">
                      {vendor.certifications.map((cert: any) => (
                        <div key={cert.id} className="flex items-center justify-between">
                          <div>
                            <p className="text-xs font-medium text-text-primary">{cert.name}</p>
                            <p className="text-2xs text-muted-foreground">{cert.issuer}</p>
                          </div>
                          <Badge variant={cert.is_valid ? "success" : "error"} size="sm">
                            {cert.is_valid ? "Valid" : "Expired"}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {vendor.notes && (
                  <div className="bg-bg-surface border border-border rounded-lg p-4">
                    <p className="text-xs font-medium text-text-primary mb-2">Notes</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{vendor.notes}</p>
                  </div>
                )}
              </div>

              {/* Right: Performance + Recent POs */}
              <div className="col-span-2 space-y-4">
                <div className="bg-bg-surface border border-border rounded-lg p-4">
                  <p className="text-xs font-medium text-text-primary mb-4">Performance Metrics</p>
                  <div className="space-y-3">
                    {performanceMetrics.map(({ label, value, unit, target, inverse }) => {
                      const good = inverse ? value <= target : value >= target;
                      const barWidth = inverse
                        ? Math.max(0, Math.min(100, 100 - (value / (target * 3)) * 100))
                        : Math.min(100, value);
                      return (
                        <div key={label}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-text-secondary">{label}</span>
                            <span className={cn("text-xs font-medium", good ? "text-emerald-400" : "text-red-400")}>
                              {value?.toFixed(1)}{unit}
                              <span className="text-muted-foreground font-normal ml-1">
                                (target: {inverse ? "≤" : "≥"}{target}{unit})
                              </span>
                            </span>
                          </div>
                          <div className="h-2 bg-bg-overlay rounded-full overflow-hidden">
                            <div
                              className={cn("h-full rounded-full transition-all", good ? "bg-emerald-500" : "bg-yellow-500")}
                              style={{ width: `${barWidth}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Recent POs summary chart */}
                {pos.length > 0 && (
                  <div className="bg-bg-surface border border-border rounded-lg p-4">
                    <p className="text-xs font-medium text-text-primary mb-3">Recent Purchase Order Values</p>
                    <ResponsiveContainer width="100%" height={160}>
                      <BarChart data={pos.slice(0, 8).reverse()} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="po_number" tick={{ fontSize: 9 }} tickLine={false} axisLine={false} />
                        <YAxis tickFormatter={v => formatBDT(v, true)} tick={{ fontSize: 9 }} width={52} tickLine={false} axisLine={false} />
                        <Tooltip formatter={(v: any) => [formatBDT(v, true), "Value"]} />
                        <Bar dataKey="total_value_bdt" radius={[3, 3, 0, 0]}>
                          {pos.slice(0, 8).reverse().map((po: any, i: number) => (
                            <Cell key={i} fill={po.is_late ? "#f87171" : "#6366f1"} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                    <p className="text-2xs text-muted-foreground mt-1">Red bars indicate late orders</p>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          {/* PURCHASE ORDERS */}
          <TabsContent value="purchase-orders" className="pt-4 pb-6">
            <div className="bg-bg-surface border border-border rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                <p className="text-sm font-medium text-text-primary">Purchase Orders</p>
                <span className="text-xs text-muted-foreground">{vendor.po_count} total · {vendor.late_po_count} late</span>
              </div>
              <table className="w-full">
                <thead className="border-b border-border">
                  <tr>{["PO Number", "Status", "Issue Date", "Value", "Late"].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-2xs font-medium text-muted-foreground uppercase tracking-wide">{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {pos.map((po: any) => (
                    <tr key={po.id} className="border-b border-border last:border-0 hover:bg-bg-elevated">
                      <td className="px-4 py-2.5 text-xs font-mono text-accent">{po.po_number}</td>
                      <td className="px-4 py-2.5">
                        <span className={cn("inline-flex items-center px-1.5 py-0.5 rounded text-2xs font-medium capitalize",
                          po.status === "delivered" ? "bg-emerald-500/10 text-emerald-400" :
                          po.status === "cancelled" ? "bg-red-500/10 text-red-400" :
                          "bg-yellow-500/10 text-yellow-400"
                        )}>{po.status?.replace(/_/g, " ")}</span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{formatDate(po.issue_date)}</td>
                      <td className="px-4 py-2.5 text-xs font-medium text-text-primary">{formatBDT(po.total_value_bdt, true)}</td>
                      <td className="px-4 py-2.5">
                        {po.is_late
                          ? <span className="inline-flex items-center gap-1 text-xs text-red-400"><AlertTriangle className="h-3 w-3" />Late</span>
                          : <span className="text-xs text-muted-foreground">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {pos.length === 0 && <div className="py-10 text-center text-sm text-muted-foreground">No purchase orders found</div>}
            </div>
          </TabsContent>

          {/* RISK ASSESSMENT */}
          <TabsContent value="risk" className="pt-4 pb-6">
            {riskLoading ? (
              <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
            ) : risk ? (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-bg-surface border border-border rounded-lg p-4 col-span-2">
                    <p className="text-xs font-medium text-text-primary mb-3">Risk Factors</p>
                    <div className="space-y-2">
                      {risk.risk_factors?.map((rf: any) => (
                        <div key={rf.factor} className="flex items-center justify-between p-3 rounded-lg bg-bg-elevated">
                          <div className="flex items-center gap-2">
                            {rf.status === "ok"
                              ? <CheckCircle className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                              : <AlertTriangle className="h-3.5 w-3.5 text-yellow-400 shrink-0" />}
                            <div>
                              <span className="text-xs text-text-primary">{rf.factor}</span>
                              {rf.detail && <p className="text-2xs text-muted-foreground mt-0.5">{rf.detail}</p>}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-1.5 bg-bg-overlay rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${Math.min(100, rf.score)}%`,
                                  background: rf.status === "ok" ? "#34d399" : "#fbbf24",
                                }}
                              />
                            </div>
                            <span className="text-xs font-medium text-text-primary w-8 text-right">{rf.score?.toFixed(0)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="bg-bg-surface border border-border rounded-lg p-4">
                      <p className="text-xs font-medium text-text-primary mb-2">Overall Risk</p>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ background: RISK_COLORS[vendor.overall_risk] ?? "#6366f1" }} />
                        <span className="text-sm font-semibold capitalize text-text-primary">{vendor.overall_risk}</span>
                      </div>
                    </div>

                    {risk.recommendation && (
                      <div className="bg-accent/8 border border-accent/20 rounded-lg p-4">
                        <div className="flex items-center gap-1.5 mb-2">
                          <BrainCircuit className="h-3.5 w-3.5 text-accent" />
                          <p className="text-xs font-medium text-accent">Recommendation</p>
                        </div>
                        <p className="text-xs text-text-secondary leading-relaxed">{risk.recommendation}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </TabsContent>

          {/* CONTACTS */}
          <TabsContent value="contacts" className="pt-4 pb-6">
            <div className="grid grid-cols-2 gap-4">
              {vendor.contacts?.length > 0 ? (
                vendor.contacts.map((c: any) => (
                  <div key={c.id} className="bg-bg-surface border border-border rounded-lg p-4 flex items-start gap-3">
                    <div className="w-9 h-9 rounded-full bg-accent/15 text-accent text-sm flex items-center justify-center font-semibold shrink-0">
                      {(c.name || "?")[0]}
                    </div>
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-semibold text-text-primary">{c.name}</p>
                        {c.is_primary && <span className="text-2xs text-accent bg-accent/10 px-1.5 py-0.5 rounded">Primary</span>}
                      </div>
                      <p className="text-2xs text-muted-foreground">{c.title}</p>
                      {c.phone && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Phone className="h-3 w-3 shrink-0" />{c.phone}
                        </div>
                      )}
                      {c.email && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Mail className="h-3 w-3 shrink-0" />{c.email}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-2 py-12 text-center text-sm text-muted-foreground">No contacts found</div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
