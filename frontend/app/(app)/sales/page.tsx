"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { salesApi } from "@/lib/api";
import { formatBDT, formatDate, riskColor, cn } from "@/lib/utils";
import { DndContext, DragOverlay, closestCenter, PointerSensor, useSensor, useSensors, DragEndEvent, DragStartEvent } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState, useCallback } from "react";
import { Drawer } from "@/components/ui/drawer";
import { Badge, RiskBadge, StatusBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend,
} from "recharts";
import type { Opportunity } from "@/types";
import {
  Search, Filter, TrendingUp, Target, Award, Users,
  LayoutDashboard, GitBranch, AlertTriangle, CheckCircle,
} from "lucide-react";
import toast from "react-hot-toast";

const STAGE_ORDER = [
  "lead_identified", "qualified", "initial_meeting", "site_survey",
  "requirements_captured", "solution_design", "boq_prepared", "tender_rfp",
  "bid_submitted", "technical_evaluation", "commercial_negotiation",
  "loi_expected", "po_received", "won", "lost", "on_hold",
];

const STAGE_LABELS: Record<string, string> = {
  lead_identified: "Lead Identified", qualified: "Qualified",
  initial_meeting: "Initial Meeting", site_survey: "Site Survey",
  requirements_captured: "Requirements Captured", solution_design: "Solution Design",
  boq_prepared: "BOQ Prepared", tender_rfp: "Tender / RFP",
  bid_submitted: "Bid Submitted", technical_evaluation: "Technical Evaluation",
  commercial_negotiation: "Commercial Negotiation", loi_expected: "LOI Expected",
  po_received: "PO Received", won: "Won", lost: "Lost", on_hold: "On Hold",
};

const STAGE_COLORS: Record<string, string> = {
  lead_identified: "#6366f1", qualified: "#8b5cf6", initial_meeting: "#a78bfa",
  site_survey: "#c4b5fd", requirements_captured: "#06b6d4", solution_design: "#0ea5e9",
  boq_prepared: "#38bdf8", tender_rfp: "#f59e0b", bid_submitted: "#f97316",
  technical_evaluation: "#fb923c", commercial_negotiation: "#ef4444",
  loi_expected: "#22c55e", po_received: "#16a34a", won: "#15803d", lost: "#6b7280", on_hold: "#9ca3af",
};

const CHART_COLORS = ["#6366f1", "#22d3ee", "#34d399", "#fbbf24", "#f87171", "#a78bfa", "#fb923c", "#38bdf8", "#c084fc", "#fb7185"];

function KpiCard({ label, value, sub, icon, color = "", accent = false }: {
  label: string; value: string; sub?: string; icon: React.ReactNode; color?: string; accent?: boolean;
}) {
  return (
    <div className={cn("rounded-lg p-4 flex items-start gap-3 border", accent ? "bg-accent/8 border-accent/30" : "bg-bg-surface border-border")}>
      <div className={cn("mt-0.5 shrink-0", color || "text-muted-foreground")}>{icon}</div>
      <div className="min-w-0">
        <p className="text-2xs text-muted-foreground truncate">{label}</p>
        <p className={cn("text-lg font-semibold mt-0.5", color || (accent ? "text-accent" : "text-text-primary"))}>{value}</p>
        {sub && <p className="text-2xs text-muted-foreground mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function OpportunityCard({ opp, onClick, dragging }: { opp: Opportunity; onClick: () => void; dragging?: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: opp.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 };
  const daysUntilDeadline = opp.tender_deadline
    ? Math.ceil((new Date(opp.tender_deadline).getTime() - Date.now()) / 86400000)
    : null;

  return (
    <div
      ref={setNodeRef} style={style} {...attributes} {...listeners} onClick={onClick}
      className={cn(
        "bg-bg-surface border border-border rounded-lg p-3 cursor-pointer hover:border-accent/40 hover:bg-bg-elevated transition-all select-none group",
        dragging && "shadow-elevated"
      )}
    >
      <div className="flex items-start justify-between gap-1 mb-1.5">
        <span className="text-2xs font-mono text-muted-foreground">{opp.reference}</span>
        {opp.risk && (
          <span className={cn("text-2xs px-1.5 py-0.5 rounded font-medium shrink-0", riskColor(opp.risk))}>
            {opp.risk.toUpperCase()}
          </span>
        )}
      </div>
      <p className="text-xs font-medium text-text-primary leading-snug mb-1 line-clamp-2">{opp.title}</p>
      {opp.customer_name && <p className="text-2xs text-muted-foreground mb-2 truncate">{opp.customer_name}</p>}
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-bold text-text-primary">{formatBDT(opp.value_bdt, true)}</span>
        <div className="flex items-center gap-1.5">
          <div className="w-10 h-1.5 bg-bg-overlay rounded-full overflow-hidden">
            <div className="h-full bg-accent rounded-full" style={{ width: `${opp.win_probability}%` }} />
          </div>
          <span className="text-2xs text-muted-foreground">{opp.win_probability}%</span>
        </div>
      </div>
      <div className="flex items-center justify-between">
        {opp.owner_name && (
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 rounded-full bg-accent/20 text-accent text-2xs flex items-center justify-center">{opp.owner_name[0]}</div>
            <span className="text-2xs text-muted-foreground truncate max-w-[80px]">{opp.owner_name}</span>
          </div>
        )}
        {daysUntilDeadline !== null && (
          <span className={cn("text-2xs", daysUntilDeadline < 0 ? "text-red-400" : daysUntilDeadline < 7 ? "text-yellow-400" : "text-muted-foreground")}>
            {daysUntilDeadline < 0 ? `${Math.abs(daysUntilDeadline)}d overdue` : `${daysUntilDeadline}d to deadline`}
          </span>
        )}
      </div>
    </div>
  );
}

function OpportunityDrawer({ id, onClose }: { id: number; onClose: () => void }) {
  const { data: opp, isLoading } = useQuery({
    queryKey: ["opportunity", id],
    queryFn: () => salesApi.opportunity(id),
    enabled: !!id,
  });

  return (
    <Drawer open={true} onClose={onClose} title={opp?.reference || "Opportunity"} subtitle={opp?.title} width="w-[580px]">
      {isLoading ? (
        <div className="p-4 space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
      ) : opp ? (
        <div className="p-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={opp.stage} />
            {opp.risk && <RiskBadge risk={opp.risk} />}
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              ["Customer", opp.customer_name], ["Project Type", opp.project_type],
              ["Value (BDT)", formatBDT(opp.value_bdt)], ["Expected Margin", `${opp.expected_margin_pct}%`],
              ["Win Probability", `${opp.win_probability}%`], ["Expected Close", formatDate(opp.expected_close_date)],
              ["Tender Deadline", formatDate(opp.tender_deadline)], ["Owner", opp.owner_name],
              ["Days in Stage", `${opp.days_in_stage} days`],
            ].map(([label, value]) => value ? (
              <div key={label}>
                <p className="text-2xs text-muted-foreground">{label}</p>
                <p className="text-xs text-text-primary font-medium">{value}</p>
              </div>
            ) : null)}
          </div>
          <div className="p-3 bg-bg-elevated border border-border rounded-lg">
            <p className="text-2xs text-muted-foreground mb-1">Weighted Value</p>
            <p className="text-xl font-bold text-accent">{formatBDT(opp.value_bdt * opp.win_probability / 100)}</p>
            <p className="text-2xs text-muted-foreground mt-0.5">{formatBDT(opp.value_bdt)} × {opp.win_probability}%</p>
          </div>
          {opp.notes && (
            <div>
              <p className="text-2xs text-muted-foreground mb-1">Notes</p>
              <p className="text-xs text-text-primary">{opp.notes}</p>
            </div>
          )}
          {opp.activities && opp.activities.length > 0 && (
            <div>
              <p className="text-xs font-medium text-text-primary mb-2">Activity History</p>
              <div className="space-y-2">
                {opp.activities.slice(0, 5).map((a: any) => (
                  <div key={a.id} className="flex gap-2 text-xs">
                    <div className="w-1.5 h-1.5 rounded-full bg-accent mt-1.5 shrink-0" />
                    <div>
                      <span className="text-muted-foreground">{a.performed_by} · </span>
                      <span className="text-text-primary">{a.description}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </Drawer>
  );
}

export default function SalesPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState("dashboard");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);

  const { data: board, isLoading } = useQuery({
    queryKey: ["sales-board"],
    queryFn: salesApi.board,
  });

  const { data: dashKpis } = useQuery({
    queryKey: ["sales-dashboard-kpis"],
    queryFn: salesApi.dashboardKpis,
    enabled: tab === "dashboard",
  });

  const { data: monthlyRev } = useQuery({
    queryKey: ["monthly-revenue"],
    queryFn: () => salesApi.monthlyRevenue(12),
    enabled: tab === "analytics" || tab === "dashboard",
  });

  const { data: pipelineMetrics } = useQuery({
    queryKey: ["pipeline-metrics"],
    queryFn: salesApi.pipelineMetrics,
    enabled: tab === "analytics",
  });

  const { data: revByProduct } = useQuery({
    queryKey: ["revenue-by-product"],
    queryFn: salesApi.revenueByProduct,
    enabled: tab === "analytics",
  });

  const { mutate: updateStage } = useMutation({
    mutationFn: ({ id, stage }: { id: number; stage: string }) => salesApi.updateStage(id, stage),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["sales-board"] }); toast.success("Stage updated"); },
    onError: () => toast.error("Failed to update stage"),
  });

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (!over || !board) return;
    const newStage = STAGE_ORDER.find(s => s === String(over.id));
    if (!newStage) return;
    updateStage({ id: Number(active.id), stage: newStage });
  }, [board, updateStage]);

  const allOpps = board ? Object.values(board).flat() as Opportunity[] : [];
  const activeOpp = allOpps.find(o => o.id === activeId);

  const filtered = (stage: string) =>
    ((board?.[stage] || []) as Opportunity[]).filter(o =>
      !search || o.title.toLowerCase().includes(search.toLowerCase()) || o.customer_name?.toLowerCase().includes(search.toLowerCase())
    );

  return (
    <div className="flex flex-col h-[calc(100vh-48px)]">
      <div className="flex items-center gap-3 px-6 py-3 border-b border-border bg-bg-surface">
        <h1 className="text-md font-semibold text-text-primary">Sales</h1>
        <div className="flex items-center gap-2 ml-auto">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="dashboard"><LayoutDashboard className="h-3 w-3 mr-1.5" />Dashboard</TabsTrigger>
              <TabsTrigger value="pipeline"><GitBranch className="h-3 w-3 mr-1.5" />Pipeline</TabsTrigger>
              <TabsTrigger value="opportunities">Opportunities</TabsTrigger>
              <TabsTrigger value="analytics">Analytics</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="w-px h-5 bg-border mx-1" />
          <Input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} icon={<Search className="h-3.5 w-3.5" />} className="w-52" />
          <Button size="sm" variant="outline"><Filter className="h-3.5 w-3.5 mr-1.5" />Filter</Button>
        </div>
      </div>

      {/* ── Dashboard tab ──────────────────────────────────────────────────────── */}
      {tab === "dashboard" && (
        <div className="flex-1 overflow-auto p-4 space-y-4">
          {/* KPI strip */}
          <div className="grid grid-cols-6 gap-3">
            <KpiCard
              label="Pipeline Value"
              value={dashKpis ? formatBDT(dashKpis.pipeline_value, true) : "—"}
              sub="Active opportunities"
              icon={<TrendingUp className="h-4 w-4" />}
              accent
            />
            <KpiCard
              label="Weighted Pipeline"
              value={dashKpis ? formatBDT(dashKpis.weighted_value, true) : "—"}
              sub="Prob-adjusted"
              icon={<Target className="h-4 w-4" />}
            />
            <KpiCard
              label="Win Rate"
              value={dashKpis ? `${dashKpis.win_rate ?? 0}%` : "—"}
              sub={dashKpis ? `${dashKpis.won_count} won / ${dashKpis.lost_count} lost` : undefined}
              icon={<Award className="h-4 w-4" />}
              color={dashKpis?.win_rate >= 40 ? "text-emerald-400" : "text-yellow-400"}
            />
            <KpiCard
              label="Revenue YTD"
              value={dashKpis ? formatBDT(dashKpis.revenue_ytd, true) : "—"}
              icon={<TrendingUp className="h-4 w-4" />}
            />
            <KpiCard
              label="Active Opportunities"
              value={dashKpis ? String(dashKpis.active_opps) : "—"}
              sub={dashKpis ? `${dashKpis.at_risk} at risk` : undefined}
              icon={<Users className="h-4 w-4" />}
              color={dashKpis?.at_risk > 0 ? "text-yellow-400" : undefined}
            />
            <KpiCard
              label="Avg Margin"
              value={dashKpis ? `${dashKpis.avg_margin ?? 0}%` : "—"}
              sub="Active pipeline"
              icon={<CheckCircle className="h-4 w-4" />}
              color={dashKpis?.avg_margin >= 25 ? "text-emerald-400" : "text-yellow-400"}
            />
          </div>

          {/* Row 2: Top Opportunities + Pipeline by Stage */}
          <div className="grid grid-cols-5 gap-4">
            <div className="col-span-3 bg-bg-surface border border-border rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-border">
                <p className="text-sm font-medium text-text-primary">Top Active Opportunities</p>
              </div>
              <table className="w-full">
                <thead className="border-b border-border">
                  <tr>{["Ref", "Title", "Customer", "Stage", "Value", "Prob%", "Owner", "Risk"].map(h => (
                    <th key={h} className="px-3 py-2 text-left text-2xs font-medium text-muted-foreground uppercase tracking-wide">{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {(dashKpis?.top_opportunities || []).map((o: any) => (
                    <tr key={o.reference} className="border-b border-border last:border-0 hover:bg-bg-elevated cursor-pointer" onClick={() => {
                      const found = allOpps.find(x => x.reference === o.reference);
                      if (found) setSelectedId(found.id);
                    }}>
                      <td className="px-3 py-2 text-2xs font-mono text-accent">{o.reference}</td>
                      <td className="px-3 py-2 text-xs text-text-primary max-w-[140px] truncate">{o.title}</td>
                      <td className="px-3 py-2 text-xs text-muted-foreground max-w-[100px] truncate">{o.customer_name}</td>
                      <td className="px-3 py-2"><StatusBadge status={o.stage} /></td>
                      <td className="px-3 py-2 text-xs font-medium text-text-primary">{formatBDT(o.value_bdt, true)}</td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-1.5">
                          <div className="w-8 h-1.5 bg-bg-overlay rounded-full overflow-hidden">
                            <div className="h-full bg-accent rounded-full" style={{ width: `${o.win_probability}%` }} />
                          </div>
                          <span className="text-2xs text-muted-foreground">{o.win_probability}%</span>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-xs text-muted-foreground">{o.owner_name}</td>
                      <td className="px-3 py-2">{o.risk && <RiskBadge risk={o.risk} />}</td>
                    </tr>
                  ))}
                  {!dashKpis && Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-b border-border">
                      {Array.from({ length: 8 }).map((_, j) => <td key={j} className="px-3 py-2"><Skeleton className="h-3.5 w-16" /></td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="col-span-2 bg-bg-surface border border-border rounded-lg p-4">
              <p className="text-sm font-medium text-text-primary mb-3">Pipeline by Stage</p>
              {dashKpis?.stages ? (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={dashKpis.stages} layout="vertical" margin={{ left: 0, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" tickFormatter={v => formatBDT(v, true)} tick={{ fontSize: 10 }} />
                    <YAxis type="category" dataKey="stage" tick={{ fontSize: 9 }} width={130}
                      tickFormatter={(v: string) => STAGE_LABELS[v] || v} />
                    <Tooltip formatter={(v: any, name: string) => name === "value" ? formatBDT(v, true) : v} />
                    <Bar dataKey="value" name="Value" fill="#6366f1" radius={[0, 3, 3, 0]}>
                      {(dashKpis?.stages || []).map((_: any, i: number) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : <div className="h-[240px] flex items-center justify-center"><Skeleton className="h-full w-full" /></div>}
            </div>
          </div>

          {/* Row 3: Monthly Revenue + By Owner */}
          <div className="grid grid-cols-5 gap-4">
            <div className="col-span-3 bg-bg-surface border border-border rounded-lg p-4">
              <p className="text-sm font-medium text-text-primary mb-3">Monthly Revenue (12M)</p>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={monthlyRev}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 10 }} tickLine={false} />
                  <YAxis tickFormatter={v => formatBDT(v, true)} tick={{ fontSize: 10 }} width={60} />
                  <Tooltip formatter={(v: any) => formatBDT(v, true)} />
                  <Area type="monotone" dataKey="revenue" stroke="#6366f1" fill="url(#revGrad)" strokeWidth={2} dot={false} name="Revenue" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="col-span-2 bg-bg-surface border border-border rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-border">
                <p className="text-sm font-medium text-text-primary">Sales Team Performance</p>
              </div>
              <table className="w-full">
                <thead className="border-b border-border">
                  <tr>{["Name", "Pipeline", "Opps", "Avg Prob", "Won"].map(h => (
                    <th key={h} className="px-3 py-2 text-left text-2xs font-medium text-muted-foreground uppercase tracking-wide">{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {(dashKpis?.by_owner || []).map((o: any) => (
                    <tr key={o.owner} className="border-b border-border last:border-0 hover:bg-bg-elevated">
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-accent/20 text-accent text-2xs flex items-center justify-center font-medium shrink-0">
                            {o.owner?.[0]}
                          </div>
                          <span className="text-xs font-medium text-text-primary truncate max-w-[90px]">{o.owner}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-xs font-medium text-text-primary">{formatBDT(o.pipeline, true)}</td>
                      <td className="px-3 py-2 text-xs text-muted-foreground">{o.opps}</td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-1.5">
                          <div className="w-10 h-1.5 bg-bg-overlay rounded-full overflow-hidden">
                            <div className="h-full bg-accent rounded-full" style={{ width: `${o.avg_prob}%` }} />
                          </div>
                          <span className="text-2xs text-muted-foreground">{o.avg_prob}%</span>
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <span className={cn("text-xs font-medium", o.won > 0 ? "text-emerald-400" : "text-muted-foreground")}>{o.won}</span>
                      </td>
                    </tr>
                  ))}
                  {!dashKpis && Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i} className="border-b border-border">
                      {Array.from({ length: 5 }).map((_, j) => <td key={j} className="px-3 py-2"><Skeleton className="h-3.5 w-16" /></td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── Pipeline (Kanban Board) tab ────────────────────────────────────────── */}
      {tab === "pipeline" && (
        <div className="flex-1 overflow-x-auto overflow-y-hidden">
          <div className="flex gap-3 p-4 h-full min-w-max">
            {isLoading ? (
              STAGE_ORDER.slice(0, 5).map(s => <div key={s} className="kanban-column shrink-0"><Skeleton className="h-full rounded-lg" /></div>)
            ) : (
              <DndContext sensors={sensors} collisionDetection={closestCenter}
                onDragStart={(e: DragStartEvent) => setActiveId(Number(e.active.id))}
                onDragEnd={handleDragEnd}>
                {STAGE_ORDER.map(stage => {
                  const items = filtered(stage);
                  const totalValue = items.reduce((s, o) => s + (o.value_bdt || 0), 0);
                  const color = STAGE_COLORS[stage];
                  return (
                    <SortableContext key={stage} items={items.map(o => o.id)} strategy={verticalListSortingStrategy} id={stage}>
                      <div className="kanban-column shrink-0 flex flex-col bg-bg-surface rounded-lg border border-border overflow-hidden" style={{ height: "calc(100vh - 120px)" }}>
                        <div className="px-3 py-2 border-b border-border">
                          <div className="flex items-center justify-between mb-0.5">
                            <div className="flex items-center gap-1.5">
                              <div className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
                              <p className="text-2xs font-medium text-text-secondary truncate">{STAGE_LABELS[stage]}</p>
                            </div>
                            <span className="text-2xs text-muted-foreground bg-bg-elevated rounded px-1.5 py-0.5">{items.length}</span>
                          </div>
                          {totalValue > 0 && <p className="text-2xs text-muted-foreground">{formatBDT(totalValue, true)}</p>}
                        </div>
                        <div className="flex-1 overflow-y-auto scrollbar-thin p-2 space-y-2">
                          {items.map(opp => (
                            <OpportunityCard key={opp.id} opp={opp} onClick={() => setSelectedId(opp.id)} />
                          ))}
                          {items.length === 0 && <div className="py-8 text-center"><p className="text-2xs text-muted-foreground">Empty</p></div>}
                        </div>
                      </div>
                    </SortableContext>
                  );
                })}
                <DragOverlay>
                  {activeOpp && <OpportunityCard opp={activeOpp} onClick={() => {}} dragging />}
                </DragOverlay>
              </DndContext>
            )}
          </div>
        </div>
      )}

      {/* ── Opportunities (List) tab ───────────────────────────────────────────── */}
      {tab === "opportunities" && (
        <div className="flex-1 overflow-auto p-4">
          <div className="bg-bg-surface border border-border rounded-lg overflow-hidden">
            <table className="w-full">
              <thead className="border-b border-border">
                <tr>{["Ref", "Title", "Customer", "Type", "Stage", "Value", "Margin%", "Prob%", "Close Date", "Owner", "Risk"].map(h => (
                  <th key={h} className="px-3 py-2.5 text-left text-2xs font-medium text-muted-foreground uppercase tracking-wide">{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {allOpps.filter(o => !search || o.title.toLowerCase().includes(search.toLowerCase())).map(opp => (
                  <tr key={opp.id} className="border-b border-border hover:bg-bg-elevated cursor-pointer" onClick={() => setSelectedId(opp.id)}>
                    <td className="px-3 py-2.5 text-2xs font-mono text-accent">{opp.reference}</td>
                    <td className="px-3 py-2.5 text-xs text-text-primary max-w-[160px] truncate">{opp.title}</td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground max-w-[120px] truncate">{opp.customer_name}</td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">{opp.project_type}</td>
                    <td className="px-3 py-2.5"><StatusBadge status={opp.stage} /></td>
                    <td className="px-3 py-2.5 text-xs font-medium text-text-primary">{formatBDT(opp.value_bdt, true)}</td>
                    <td className="px-3 py-2.5 text-xs text-text-primary">{opp.expected_margin_pct}%</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <div className="w-8 h-1.5 bg-bg-overlay rounded-full overflow-hidden">
                          <div className="h-full bg-accent rounded-full" style={{ width: `${opp.win_probability}%` }} />
                        </div>
                        <span className="text-2xs text-muted-foreground">{opp.win_probability}%</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">{formatDate(opp.expected_close_date)}</td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">{opp.owner_name}</td>
                    <td className="px-3 py-2.5">{opp.risk && <RiskBadge risk={opp.risk} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Analytics tab ─────────────────────────────────────────────────────── */}
      {tab === "analytics" && (
        <div className="flex-1 overflow-auto p-4 space-y-4">
          {pipelineMetrics && (
            <div className="grid grid-cols-4 gap-3">
              {[
                { label: "Total Opportunities", value: pipelineMetrics.total_opportunities },
                { label: "Pipeline Value", value: formatBDT(pipelineMetrics.pipeline_value, true) },
                { label: "Weighted Value", value: formatBDT(pipelineMetrics.weighted_value, true) },
                { label: "Win Rate", value: `${pipelineMetrics.win_rate_pct}%` },
              ].map(({ label, value }) => (
                <div key={label} className="bg-bg-surface border border-border rounded-lg p-3">
                  <p className="text-xs text-muted-foreground mb-1">{label}</p>
                  <p className="text-xl font-bold text-text-primary">{value}</p>
                </div>
              ))}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-bg-surface border border-border rounded-lg p-4">
              <h3 className="text-sm font-medium text-text-primary mb-4">Monthly Revenue</h3>
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={monthlyRev}>
                  <defs>
                    <linearGradient id="rv" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 10 }} tickLine={false} />
                  <YAxis tickFormatter={v => formatBDT(v, true)} tick={{ fontSize: 10 }} width={60} />
                  <Tooltip formatter={(v: any) => formatBDT(v, true)} />
                  <Area type="monotone" dataKey="revenue" stroke="#6366f1" fill="url(#rv)" strokeWidth={2} dot={false} name="Revenue" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-bg-surface border border-border rounded-lg p-4">
              <h3 className="text-sm font-medium text-text-primary mb-4">Revenue by Product</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={revByProduct} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" tickFormatter={v => formatBDT(v, true)} tick={{ fontSize: 10 }} />
                  <YAxis type="category" dataKey="product" tick={{ fontSize: 10 }} width={120} />
                  <Tooltip formatter={(v: any) => formatBDT(v, true)} />
                  <Bar dataKey="revenue" radius={[0, 3, 3, 0]}>
                    {(revByProduct as any[] || []).map((_: any, i: number) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {selectedId && <OpportunityDrawer id={selectedId} onClose={() => setSelectedId(null)} />}
    </div>
  );
}
