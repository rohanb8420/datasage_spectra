"use client";
import { useQuery } from "@tanstack/react-query";
import { customersApi } from "@/lib/api";
import { formatBDT, formatDate, cn } from "@/lib/utils";
import { useParams } from "next/navigation";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, Phone, Mail, Globe, MapPin, Star, BrainCircuit, ArrowLeft, Activity, Video, FileText, MessageSquare, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const ACTIVITY_ICONS: Record<string, { icon: React.ElementType; color: string }> = {
  call:       { icon: Phone,         color: "text-blue-400 bg-blue-400/10" },
  email:      { icon: Mail,          color: "text-purple-400 bg-purple-400/10" },
  meeting:    { icon: Video,         color: "text-emerald-400 bg-emerald-400/10" },
  submission: { icon: FileText,      color: "text-yellow-400 bg-yellow-400/10" },
  note:       { icon: MessageSquare, color: "text-cyan-400 bg-cyan-400/10" },
};

export default function CustomerProfilePage() {
  const { id } = useParams();
  const customerId = Number(id);

  const { data: customer, isLoading } = useQuery({
    queryKey: ["customer", customerId],
    queryFn: () => customersApi.get(customerId),
    enabled: !!customerId,
  });

  const { data: orders } = useQuery({
    queryKey: ["customer-orders", customerId],
    queryFn: () => customersApi.orders(customerId),
    enabled: !!customerId,
  });

  const { data: opps } = useQuery({
    queryKey: ["customer-opportunities", customerId],
    queryFn: () => customersApi.opportunities(customerId),
    enabled: !!customerId,
  });

  const { data: projects } = useQuery({
    queryKey: ["customer-projects", customerId],
    queryFn: () => customersApi.projects(customerId),
    enabled: !!customerId,
  });

  const { data: revenueHistory } = useQuery({
    queryKey: ["customer-revenue-history", customerId],
    queryFn: () => customersApi.revenueHistory(customerId),
    enabled: !!customerId,
  });

  const { data: nextBest } = useQuery({
    queryKey: ["customer-next-best", customerId],
    queryFn: () => customersApi.nextBestProduct(customerId),
    enabled: !!customerId,
  });

  const { data: activities } = useQuery({
    queryKey: ["customer-activities", customerId],
    queryFn: () => customersApi.activities(customerId),
    enabled: !!customerId,
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-32 rounded-lg" />
        <Skeleton className="h-96 rounded-lg" />
      </div>
    );
  }

  if (!customer) return null;

  const hasOverdueAndOpportunity = customer.overdue_balance > 0 && (customer.active_opportunities || 0) > 0;

  return (
    <div className="flex flex-col h-full">
      {/* Overdue warning banner */}
      {hasOverdueAndOpportunity && (
        <div className="px-6 py-3 bg-red-500/10 border-b border-red-500/20 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
          <p className="text-sm text-red-300">
            <span className="font-medium">{customer.name}</span> has an overdue balance of {formatBDT(customer.overdue_balance, true)} with {customer.active_opportunities} active {customer.active_opportunities === 1 ? "opportunity" : "opportunities"}.
            Review credit hold policy before submitting bids.
          </p>
        </div>
      )}

      {/* Header */}
      <div className="px-6 pt-4 pb-0 border-b border-border">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <Link href="/customers">
              <Button size="icon" variant="ghost" className="h-7 w-7 mr-1">
                <ArrowLeft className="h-3.5 w-3.5" />
              </Button>
            </Link>
            <div className="w-10 h-10 rounded-lg bg-accent/20 text-accent flex items-center justify-center font-semibold text-sm">
              {customer.short_name?.slice(0, 2) || customer.name[0]}
            </div>
            <div>
              <h1 className="text-lg font-semibold text-text-primary">{customer.name}</h1>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs text-muted-foreground">{customer.segment}</span>
                {customer.city && <span className="text-xs text-muted-foreground">· {customer.city}</span>}
                <StatusBadge status={customer.credit_status || "good"} />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" asChild>
              <Link href={`/ai-analyst?q=What should we recommend to ${encodeURIComponent(customer.name)}?`}>
                <BrainCircuit className="h-3.5 w-3.5 mr-1.5" />AI Insights
              </Link>
            </Button>
          </div>
        </div>

        {/* KPI strip */}
        <div className="grid grid-cols-7 gap-px bg-border rounded-t-lg overflow-hidden mb-0">
          {[
            { label: "Lifetime Revenue", value: formatBDT(customer.lifetime_revenue, true), color: "" },
            { label: "Outstanding", value: formatBDT(customer.outstanding_balance, true), color: "" },
            { label: "Overdue", value: customer.overdue_balance > 0 ? formatBDT(customer.overdue_balance, true) : "—", color: customer.overdue_balance > 0 ? "text-red-400" : "" },
            { label: "Credit Limit", value: formatBDT(customer.credit_limit, true), color: "" },
            { label: "Active Opps", value: String(customer.active_opportunities || 0), color: "" },
            { label: "Active Projects", value: String(customer.active_projects || 0), color: "" },
            { label: "Health Score", value: `${Math.round(customer.health_score)}/100`, color: customer.health_score >= 75 ? "text-emerald-400" : customer.health_score >= 50 ? "text-yellow-400" : "text-red-400" },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-bg-surface px-4 py-3 text-center">
              <p className="text-2xs text-muted-foreground">{label}</p>
              <p className={cn("text-sm font-semibold mt-0.5", color || "text-text-primary")}>{value}</p>
            </div>
          ))}
        </div>

        <Tabs defaultValue="overview">
          <TabsList className="mt-0">
            {["overview", "orders", "projects", "opportunities", "activity"].map(t => (
              <TabsTrigger key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="overview" className="pt-4 pb-6">
            <div className="grid grid-cols-3 gap-4">
              {/* Left: Contact + Addresses */}
              <div className="col-span-1 space-y-4">
                <div className="bg-bg-surface border border-border rounded-lg p-4">
                  <p className="text-xs font-medium text-text-primary mb-3">Contact Information</p>
                  <div className="space-y-2">
                    {customer.phone && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Phone className="h-3.5 w-3.5" />{customer.phone}
                      </div>
                    )}
                    {customer.email && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Mail className="h-3.5 w-3.5" />{customer.email}
                      </div>
                    )}
                    {customer.website && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Globe className="h-3.5 w-3.5" />{customer.website}
                      </div>
                    )}
                    {customer.address && (
                      <div className="flex items-start gap-2 text-xs text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0" />{customer.address}
                      </div>
                    )}
                  </div>
                </div>

                {/* Key contacts */}
                {customer.contacts && customer.contacts.length > 0 && (
                  <div className="bg-bg-surface border border-border rounded-lg p-4">
                    <p className="text-xs font-medium text-text-primary mb-3">Key Contacts</p>
                    <div className="space-y-3">
                      {customer.contacts.map((c: any) => (
                        <div key={c.id} className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-accent/15 text-accent text-xs flex items-center justify-center font-medium shrink-0">
                            {c.name[0]}
                          </div>
                          <div>
                            <p className="text-xs font-medium text-text-primary">{c.name} {c.is_primary && <span className="text-2xs text-accent">· Primary</span>}</p>
                            <p className="text-2xs text-muted-foreground">{c.title}</p>
                            {c.email && <p className="text-2xs text-muted-foreground">{c.email}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Customer Notes */}
                {customer.notes && (
                  <div className="bg-bg-surface border border-border rounded-lg p-4">
                    <p className="text-xs font-medium text-text-primary mb-2">Account Notes</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{customer.notes}</p>
                  </div>
                )}

                {/* Next Best Product */}
                {nextBest && nextBest.product_name && (
                  <div className="bg-bg-elevated border border-accent/25 rounded-lg p-4">
                    <div className="flex items-center gap-1.5 mb-3">
                      <Star className="h-3.5 w-3.5 text-accent" />
                      <p className="text-xs font-medium text-accent">Next Best Product</p>
                    </div>
                    <p className="text-sm font-semibold text-text-primary mb-1">{nextBest.product_name}</p>
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-16 h-1.5 bg-bg-overlay rounded-full">
                        <div className="h-full bg-accent rounded-full" style={{ width: `${nextBest.recommendation_score}%` }} />
                      </div>
                      <span className="text-xs text-accent font-medium">{nextBest.recommendation_score}% match</span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed mb-2">{nextBest.reasoning}</p>
                    {nextBest.expected_revenue_bdt > 0 && (
                      <p className="text-xs text-text-primary">Est. revenue: {formatBDT(nextBest.expected_revenue_bdt, true)}</p>
                    )}
                    <Button size="sm" className="mt-2 w-full">{nextBest.suggested_action}</Button>
                  </div>
                )}
              </div>

              {/* Right: Revenue chart + account terms */}
              <div className="col-span-2 space-y-4">
                <div className="bg-bg-surface border border-border rounded-lg p-4">
                  <p className="text-xs font-medium text-text-primary mb-3">Revenue History (12M)</p>
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={revenueHistory}>
                      <defs>
                        <linearGradient id="custRevGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 10 }} tickLine={false} />
                      <YAxis tickFormatter={v => formatBDT(v, true)} tick={{ fontSize: 10 }} width={55} />
                      <Tooltip formatter={(v: any) => formatBDT(v, true)} />
                      <Area type="monotone" dataKey="revenue" stroke="#6366f1" fill="url(#custRevGrad)" strokeWidth={2} dot={false} name="Revenue" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {[
                    ["Payment Terms", `Net ${customer.payment_terms_days} days`],
                    ["Relationship Owner", customer.relationship_owner_name],
                    ["Industry", customer.industry],
                    ["Division", customer.division],
                    ["Credit Status", customer.credit_status],
                    ["Tax ID", customer.tax_id || "—"],
                  ].map(([label, value]) => (
                    <div key={label} className="bg-bg-surface border border-border rounded-lg p-3">
                      <p className="text-2xs text-muted-foreground">{label}</p>
                      <p className="text-xs font-medium text-text-primary mt-0.5">{value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="orders" className="pt-4 pb-6">
            <div className="bg-bg-surface border border-border rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="border-b border-border">
                  <tr>{["Invoice #", "Status", "Issue Date", "Due Date", "Total", "Paid", "Outstanding", "Overdue"].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-2xs font-medium text-muted-foreground uppercase tracking-wide">{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {(orders || []).map((inv: any) => (
                    <tr key={inv.id} className="border-b border-border hover:bg-bg-elevated">
                      <td className="px-4 py-2.5 text-xs font-mono text-accent">{inv.invoice_number}</td>
                      <td className="px-4 py-2.5"><StatusBadge status={inv.status} /></td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{formatDate(inv.issue_date)}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{formatDate(inv.due_date)}</td>
                      <td className="px-4 py-2.5 text-xs font-medium text-text-primary">{formatBDT(inv.total_amount, true)}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{formatBDT(inv.paid_amount, true)}</td>
                      <td className="px-4 py-2.5 text-xs text-text-primary">{formatBDT(inv.outstanding_amount, true)}</td>
                      <td className="px-4 py-2.5 text-xs">{inv.days_overdue > 0 ? <span className="text-red-400">{inv.days_overdue}d</span> : <span className="text-muted-foreground">—</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!(orders || []).length && <div className="py-10 text-center text-sm text-muted-foreground">No invoices found</div>}
            </div>
          </TabsContent>

          <TabsContent value="projects" className="pt-4 pb-6">
            <div className="bg-bg-surface border border-border rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="border-b border-border">
                  <tr>{["Reference", "Name", "Type", "Status", "PM", "Contract Value", "Completion", "Margin"].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-2xs font-medium text-muted-foreground uppercase tracking-wide">{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {(projects || []).map((p: any) => (
                    <tr key={p.id} className="border-b border-border hover:bg-bg-elevated">
                      <td className="px-4 py-2.5 text-xs font-mono text-accent">{p.reference}</td>
                      <td className="px-4 py-2.5 text-xs text-text-primary max-w-[180px] truncate">{p.name}</td>
                      <td className="px-4 py-2.5"><Badge variant="neutral" size="sm">{p.project_type}</Badge></td>
                      <td className="px-4 py-2.5"><StatusBadge status={p.status} /></td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{p.project_manager_name}</td>
                      <td className="px-4 py-2.5 text-xs font-medium text-text-primary">{formatBDT(p.contract_value, true)}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <div className="w-12 h-1.5 bg-bg-overlay rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${p.completion_pct}%` }} />
                          </div>
                          <span className="text-2xs text-muted-foreground">{Math.round(p.completion_pct)}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-text-primary">{p.margin_pct?.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!(projects || []).length && <div className="py-10 text-center text-sm text-muted-foreground">No projects found</div>}
            </div>
          </TabsContent>

          <TabsContent value="opportunities" className="pt-4 pb-6">
            <div className="bg-bg-surface border border-border rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="border-b border-border">
                  <tr>{["Reference", "Title", "Stage", "Value", "Probability", "Close Date", "Owner"].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-2xs font-medium text-muted-foreground uppercase tracking-wide">{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {(opps || []).map((o: any) => (
                    <tr key={o.id} className="border-b border-border hover:bg-bg-elevated">
                      <td className="px-4 py-2.5 text-xs font-mono text-accent">{o.reference}</td>
                      <td className="px-4 py-2.5 text-xs text-text-primary max-w-[180px] truncate">{o.title}</td>
                      <td className="px-4 py-2.5"><StatusBadge status={o.stage} /></td>
                      <td className="px-4 py-2.5 text-xs font-medium text-text-primary">{formatBDT(o.value_bdt, true)}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{o.win_probability}%</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{formatDate(o.expected_close_date)}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{o.owner_name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!(opps || []).length && <div className="py-10 text-center text-sm text-muted-foreground">No opportunities found</div>}
            </div>
          </TabsContent>

          <TabsContent value="activity" className="pt-4 pb-6">
            {!(activities || []).length ? (
              <div className="bg-bg-surface border border-border rounded-lg p-10 flex items-center justify-center">
                <div className="text-center">
                  <Activity className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No activity recorded yet</p>
                </div>
              </div>
            ) : (
              <div className="bg-bg-surface border border-border rounded-lg p-6">
                <div className="flex items-center justify-between mb-5">
                  <p className="text-sm font-medium text-text-primary">Activity Timeline</p>
                  <span className="text-xs text-muted-foreground">{(activities || []).length} events</span>
                </div>
                <div className="relative">
                  <div className="absolute left-[19px] top-0 bottom-0 w-px bg-border" />
                  <div className="space-y-0">
                    {(activities || []).map((act: any) => {
                      const meta = ACTIVITY_ICONS[act.activity_type] || { icon: CheckCircle, color: "text-muted-foreground bg-bg-elevated" };
                      const Icon = meta.icon;
                      return (
                        <div key={act.id} className="relative flex gap-4 pb-6 last:pb-0">
                          <div className={cn("relative z-10 w-9 h-9 rounded-full flex items-center justify-center shrink-0", meta.color)}>
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="flex-1 min-w-0 pt-1">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-xs font-medium text-text-primary capitalize">{act.activity_type}</p>
                                <p className="text-xs text-muted-foreground mt-0.5">{act.description}</p>
                              </div>
                              <span className="text-2xs text-muted-foreground shrink-0 mt-0.5">
                                {act.created_at ? formatDate(act.created_at) : "—"}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 mt-1.5">
                              <span className="text-2xs text-muted-foreground">{act.performed_by}</span>
                              <span className="text-2xs text-muted-foreground">·</span>
                              <span className="text-2xs text-accent truncate">{act.opportunity_ref} — {act.opportunity_title}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
