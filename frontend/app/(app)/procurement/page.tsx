"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { procurementApi, vendorsApi, productsApi, forecastingApi } from "@/lib/api";
import { formatBDT, formatDate, formatPct, riskColor, cn } from "@/lib/utils";
import { DndContext, DragOverlay, closestCenter, PointerSensor, useSensor, useSensors, DragEndEvent, DragStartEvent } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { Drawer } from "@/components/ui/drawer";
import { Badge, RiskBadge, StatusBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Cell, PieChart, Pie, Legend, ScatterChart, Scatter, ZAxis, ReferenceLine,
  AreaChart, Area,
} from "recharts";
import type { Requisition } from "@/types";
import {
  Search, Filter, BrainCircuit, Calculator, TrendingDown, TrendingUp,
  AlertTriangle, ShoppingCart, CheckCircle, Package, LayoutDashboard,
  Database, BarChart2, Layers, GitBranch,
} from "lucide-react";
import toast from "react-hot-toast";

const STAGE_ORDER = [
  "requisition_raised", "sourcing", "vendors_contacted", "rfq_issued",
  "bids_received", "technical_evaluation", "commercial_evaluation",
  "negotiation", "vendor_selected", "approval", "po_issued",
  "in_transit", "delivered", "closed",
];

const STAGE_LABELS: Record<string, string> = {
  requisition_raised: "Requisition Raised",
  sourcing: "Sourcing",
  vendors_contacted: "Vendors Contacted",
  rfq_issued: "RFQ Issued",
  bids_received: "Bids Received",
  technical_evaluation: "Technical Evaluation",
  commercial_evaluation: "Commercial Evaluation",
  negotiation: "Negotiation",
  vendor_selected: "Vendor Selected",
  approval: "Approval",
  po_issued: "PO Issued",
  in_transit: "In Transit",
  delivered: "Delivered",
  closed: "Closed",
};

const STAGE_COLORS: Record<string, string> = {
  requisition_raised: "#6366f1", sourcing: "#8b5cf6",
  rfq_issued: "#06b6d4", bids_received: "#0ea5e9",
  technical_evaluation: "#f59e0b", commercial_evaluation: "#f97316",
  negotiation: "#ef4444", vendor_selected: "#22c55e",
  approval: "#84cc16", po_issued: "#10b981",
  in_transit: "#06b6d4", delivered: "#34d399", closed: "#6b7280",
};

const CHART_COLORS = ["#6366f1", "#22d3ee", "#34d399", "#fbbf24", "#f87171", "#a78bfa", "#fb923c", "#38bdf8"];

const VENDOR_CATEGORIES = [
  { value: "", label: "All Categories" },
  { value: "gas_supplier", label: "Gas Supplier" },
  { value: "equipment_manufacturer", label: "Equipment Manufacturer" },
  { value: "component_supplier", label: "Component Supplier" },
  { value: "engineering_contractor", label: "Engineering Contractor" },
  { value: "logistics", label: "Logistics" },
];

function KpiCard({ label, value, sub, icon, color = "" }: { label: string; value: string; sub?: string; icon: React.ReactNode; color?: string }) {
  return (
    <div className="bg-bg-surface border border-border rounded-lg p-4 flex items-start gap-3">
      <div className={cn("mt-0.5 shrink-0", color || "text-muted-foreground")}>{icon}</div>
      <div className="min-w-0">
        <p className="text-2xs text-muted-foreground truncate">{label}</p>
        <p className={cn("text-lg font-semibold mt-0.5", color || "text-text-primary")}>{value}</p>
        {sub && <p className="text-2xs text-muted-foreground mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function RequisitionCard({ req, onClick, dragging }: { req: Requisition; onClick: () => void; dragging?: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: req.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 };
  const daysUntil = req.required_by_date
    ? Math.ceil((new Date(req.required_by_date).getTime() - Date.now()) / 86400000)
    : null;

  return (
    <div
      ref={setNodeRef} style={style} {...attributes} {...listeners} onClick={onClick}
      className={cn(
        "group bg-bg-surface border border-border rounded-lg p-3 cursor-pointer hover:border-accent/40 hover:bg-bg-elevated transition-all select-none",
        dragging && "shadow-elevated"
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <span className="text-2xs font-mono text-muted-foreground">{req.reference}</span>
        {req.risk && (
          <span className={cn("text-2xs px-1.5 py-0.5 rounded font-medium shrink-0", riskColor(req.risk))}>
            {req.risk.toUpperCase()}
          </span>
        )}
      </div>
      <p className="text-xs font-medium text-text-primary leading-snug mb-2 line-clamp-2">{req.title}</p>
      {req.customer_name && <p className="text-2xs text-muted-foreground mb-2 truncate">{req.customer_name}</p>}
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-text-primary">{formatBDT(req.estimated_value_bdt, true)}</span>
        <div className="flex items-center gap-2">
          {req.quotation_count > 0 && <span className="text-2xs text-muted-foreground">{req.quotation_count} bids</span>}
          {daysUntil !== null && (
            <span className={cn("text-2xs", daysUntil < 0 ? "text-red-400" : daysUntil < 7 ? "text-yellow-400" : "text-muted-foreground")}>
              {daysUntil < 0 ? `${Math.abs(daysUntil)}d late` : `${daysUntil}d`}
            </span>
          )}
        </div>
      </div>
      {req.buyer_name && (
        <div className="mt-2 flex items-center gap-1.5">
          <div className="w-4 h-4 rounded-full bg-accent/20 text-accent text-2xs flex items-center justify-center font-medium">
            {req.buyer_name[0]}
          </div>
          <span className="text-2xs text-muted-foreground truncate">{req.buyer_name}</span>
        </div>
      )}
    </div>
  );
}

function RequisitionDrawer({ id, onClose }: { id: number; onClose: () => void }) {
  const { data: req, isLoading } = useQuery({
    queryKey: ["requisition", id],
    queryFn: () => procurementApi.requisition(id),
    enabled: !!id,
  });

  if (!req && !isLoading) return null;

  return (
    <Drawer open={true} onClose={onClose} title={isLoading ? "Loading..." : req?.reference} subtitle={isLoading ? undefined : req?.title} width="w-[640px]">
      {isLoading ? (
        <div className="p-4 space-y-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
      ) : req ? (
        <div className="p-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={req.stage?.replace(/_/g, " ")} />
            {req.risk && <RiskBadge risk={req.risk} />}
            {req.urgency && <Badge variant={req.urgency === "critical" ? "error" : req.urgency === "urgent" ? "warning" : "neutral"}>{req.urgency}</Badge>}
            {req.approval_status && <Badge variant={req.approval_status === "approved" ? "success" : req.approval_status === "rejected" ? "error" : "warning"}>{req.approval_status}</Badge>}
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              ["Category", req.item_category], ["Customer", req.customer_name],
              ["Project", req.project_name], ["Required By", formatDate(req.required_by_date)],
              ["Estimated Value", formatBDT(req.estimated_value_bdt)], ["Buyer", req.buyer_name],
            ].map(([label, value]) => value ? (
              <div key={label}>
                <p className="text-2xs text-muted-foreground mb-0.5">{label}</p>
                <p className="text-xs text-text-primary">{value}</p>
              </div>
            ) : null)}
          </div>
          {req.specifications && (
            <div className="p-3 rounded-lg bg-bg-elevated border border-border">
              <p className="text-2xs text-muted-foreground mb-1">Specifications</p>
              <p className="text-xs text-text-primary leading-relaxed">{req.specifications}</p>
            </div>
          )}
          {req.ai_recommendation && (
            <div className="p-3 rounded-lg bg-accent/8 border border-accent/20">
              <div className="flex items-center gap-1.5 mb-1.5">
                <BrainCircuit className="h-3.5 w-3.5 text-accent" />
                <p className="text-xs font-medium text-accent">AI Recommendation</p>
              </div>
              <p className="text-xs text-text-primary leading-relaxed">{req.ai_recommendation}</p>
            </div>
          )}
          {req.quotations && req.quotations.length > 0 && (
            <div>
              <p className="text-xs font-medium text-text-primary mb-2">Vendor Quotations ({req.quotations.length})</p>
              <div className="space-y-2">
                {req.quotations.map((q: any) => (
                  <div key={q.id} className={cn("p-3 rounded-lg border", q.is_recommended ? "border-accent/40 bg-accent/5" : "border-border bg-bg-elevated")}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-medium text-text-primary">{q.vendor_name}</p>
                        {q.is_recommended && <Badge variant="default" size="sm">Recommended</Badge>}
                      </div>
                      <p className="text-xs font-bold text-text-primary">{formatBDT(q.total_landed_cost)}</p>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-2xs text-muted-foreground">
                      <span>Lead: {q.lead_time_days}d</span>
                      <span>Tech: {q.technical_compliance_pct}%</span>
                      <span>OTD: {q.on_time_delivery_pct}%</span>
                    </div>
                    {q.recommendation_reason && <p className="text-2xs text-accent mt-1.5">{q.recommendation_reason}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
          {req.notes && (
            <div>
              <p className="text-2xs text-muted-foreground mb-1">Notes</p>
              <p className="text-xs text-text-primary">{req.notes}</p>
            </div>
          )}
        </div>
      ) : null}
    </Drawer>
  );
}

const ACTIVE_STAGES = STAGE_ORDER.filter(s => !["closed", "delivered"].includes(s));

export default function ProcurementPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [tab, setTab] = useState("dashboard");
  const [vendorSearch, setVendorSearch] = useState("");
  const [vendorCategory, setVendorCategory] = useState("");

  const { data: board, isLoading } = useQuery({
    queryKey: ["procurement-board"],
    queryFn: procurementApi.board,
  });

  const { data: procKpis } = useQuery({
    queryKey: ["procurement-kpis"],
    queryFn: procurementApi.dashboardKpis,
    enabled: tab === "dashboard",
  });

  const { data: spendByVendor } = useQuery({
    queryKey: ["spend-by-vendor"],
    queryFn: procurementApi.spendByVendor,
    enabled: tab === "spend-cube" || tab === "dashboard",
  });

  const { data: spendByCategory } = useQuery({
    queryKey: ["spend-by-category"],
    queryFn: procurementApi.spendByCategory,
    enabled: tab === "spend-cube" || tab === "dashboard",
  });

  const { data: monthlySpend } = useQuery({
    queryKey: ["monthly-spend"],
    queryFn: procurementApi.monthlySpend,
    enabled: tab === "spend-cube" || tab === "dashboard",
  });

  const { data: vendors } = useQuery({
    queryKey: ["vendors-risk"],
    queryFn: () => vendorsApi.list({ page_size: 45 }),
    enabled: tab === "vendor-analytics",
  });

  const { data: vendorList } = useQuery({
    queryKey: ["vendors-db", { vendorSearch, vendorCategory }],
    queryFn: () => vendorsApi.list({ search: vendorSearch || undefined, category: vendorCategory || undefined }),
    enabled: tab === "vendor-db",
  });

  const { data: forecastData } = useQuery({
    queryKey: ["procurement-forecast"],
    queryFn: () => forecastingApi.demand(),
    enabled: tab === "demand",
  });

  const { mutate: calculateCost, data: costResult, isPending: costPending } = useMutation({
    mutationFn: (model: Record<string, number>) => productsApi.costModel(model),
    onError: () => toast.error("Calculation failed"),
  });

  const [costModel, setCostModel] = useState({
    raw_materials: 500000, imported_components: 5000, local_components: 200000,
    exchange_rate: 110, freight: 50000, customs_pct: 5,
    engineering_hours: 80, hourly_rate: 2500, labour: 150000,
    installation: 80000, testing_commissioning: 40000, warranty_pct: 2,
    financing_pct: 1.5, contingency_pct: 5, target_margin_pct: 28,
  });

  const forecastItems = useMemo(() => {
    if (!forecastData) return { shortage: [], surplus: [], balanced: [] };
    const byProduct: Record<number, any> = {};
    for (const r of forecastData as any[]) {
      if (!byProduct[r.product_id]) byProduct[r.product_id] = { ...r, periods: [] };
      byProduct[r.product_id].periods.push(r);
    }
    const items = Object.values(byProduct) as any[];
    return {
      shortage: items.filter(i => i.expected_shortage > 0).sort((a, b) => b.expected_shortage - a.expected_shortage),
      surplus: items.filter(i => i.expected_surplus > 50 && i.expected_shortage === 0),
      balanced: items.filter(i => i.expected_shortage === 0 && i.expected_surplus <= 50),
    };
  }, [forecastData]);

  const { mutate: updateStage } = useMutation({
    mutationFn: ({ id, stage }: { id: number; stage: string }) => procurementApi.updateStage(id, stage),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["procurement-board"] }); toast.success("Stage updated"); },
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

  const filteredBoard = board
    ? Object.fromEntries(
        Object.entries(board).map(([stage, items]) => [
          stage,
          (items as Requisition[]).filter(r =>
            !search || r.title.toLowerCase().includes(search.toLowerCase()) || r.reference?.toLowerCase().includes(search.toLowerCase())
          ),
        ])
      )
    : {};

  const allItems = board ? Object.values(board).flat() as Requisition[] : [];
  const activeItem = allItems.find(r => r.id === activeId);
  const activeReqs = allItems.filter(r => ACTIVE_STAGES.includes(r.stage || ""));

  return (
    <div className="flex flex-col h-[calc(100vh-48px)]">
      {/* Top bar */}
      <div className="flex items-center gap-3 px-6 py-3 border-b border-border bg-bg-surface">
        <h1 className="text-md font-semibold text-text-primary">Procurement</h1>
        <div className="flex items-center gap-2 ml-auto">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="dashboard"><LayoutDashboard className="h-3 w-3 mr-1.5" />Dashboard</TabsTrigger>
              <TabsTrigger value="tenders">Active Tenders</TabsTrigger>
              <TabsTrigger value="vendor-db"><Database className="h-3 w-3 mr-1.5" />Vendor Database</TabsTrigger>
              <TabsTrigger value="vendor-analytics">Vendor Analytics</TabsTrigger>
              <TabsTrigger value="spend-cube"><Layers className="h-3 w-3 mr-1.5" />Spend Cube</TabsTrigger>
              <TabsTrigger value="pipeline"><GitBranch className="h-3 w-3 mr-1.5" />Pipeline</TabsTrigger>
              <TabsTrigger value="cost-model">Cost Model</TabsTrigger>
              <TabsTrigger value="demand">Demand</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="w-px h-5 bg-border mx-1" />
          <Input
            placeholder="Search requisitions..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            icon={<Search className="h-3.5 w-3.5" />}
            className="w-52"
          />
          <Button size="sm" variant="outline"><Filter className="h-3.5 w-3.5 mr-1.5" />Filter</Button>
        </div>
      </div>

      {/* ── Dashboard tab ──────────────────────────────────────────────────────── */}
      {tab === "dashboard" && (
        <div className="flex-1 overflow-auto p-4 space-y-4">
          {/* KPI strip */}
          <div className="grid grid-cols-6 gap-3">
            <KpiCard
              label="Active Tenders"
              value={procKpis?.active_tenders ?? "—"}
              sub={procKpis ? `${procKpis.overdue_count} overdue` : undefined}
              icon={<Package className="h-4 w-4" />}
            />
            <KpiCard
              label="Active Value"
              value={procKpis ? formatBDT(procKpis.active_value, true) : "—"}
              icon={<BarChart2 className="h-4 w-4" />}
              color="text-accent"
            />
            <KpiCard
              label="YTD Spend"
              value={procKpis ? formatBDT(procKpis.total_spend_ytd, true) : "—"}
              sub={procKpis ? `${procKpis.total_pos} POs` : undefined}
              icon={<TrendingUp className="h-4 w-4" />}
            />
            <KpiCard
              label="Late POs"
              value={procKpis ? `${procKpis.late_pos}` : "—"}
              sub={procKpis ? `of ${procKpis.total_pos} total` : undefined}
              icon={<AlertTriangle className="h-4 w-4" />}
              color={procKpis?.late_pos > 0 ? "text-red-400" : "text-emerald-400"}
            />
            <KpiCard
              label="Avg OTD Rate"
              value={procKpis ? `${procKpis.avg_otd}%` : "—"}
              icon={<CheckCircle className="h-4 w-4" />}
              color={procKpis?.avg_otd >= 90 ? "text-emerald-400" : "text-yellow-400"}
            />
            <KpiCard
              label="High Risk Vendors"
              value={procKpis ? `${procKpis.high_risk_vendors} / ${procKpis.total_vendors}` : "—"}
              icon={<AlertTriangle className="h-4 w-4" />}
              color={procKpis?.high_risk_vendors > 0 ? "text-red-400" : "text-emerald-400"}
            />
          </div>

          {/* Charts row 1 */}
          <div className="grid grid-cols-5 gap-4">
            <div className="col-span-3 bg-bg-surface border border-border rounded-lg p-4">
              <p className="text-sm font-medium text-text-primary mb-3">Monthly Spend Trend</p>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={monthlySpend}>
                  <defs>
                    <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 10 }} tickLine={false} />
                  <YAxis tickFormatter={v => formatBDT(v, true)} tick={{ fontSize: 10 }} width={60} />
                  <Tooltip formatter={(v: any) => formatBDT(v, true)} />
                  <Area type="monotone" dataKey="spend" stroke="#6366f1" fill="url(#spendGrad)" strokeWidth={2} dot={false} name="Spend" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="col-span-2 bg-bg-surface border border-border rounded-lg p-4">
              <p className="text-sm font-medium text-text-primary mb-3">Spend by Category</p>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={spendByCategory} dataKey="value" nameKey="category" cx="50%" cy="50%" outerRadius={75} innerRadius={35} strokeWidth={0}>
                    {spendByCategory?.map((_: any, i: number) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: any) => formatBDT(v, true)} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Charts row 2 */}
          <div className="grid grid-cols-5 gap-4">
            <div className="col-span-2 bg-bg-surface border border-border rounded-lg p-4">
              <p className="text-sm font-medium text-text-primary mb-3">Active Tenders by Stage</p>
              {procKpis?.stages ? (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={procKpis.stages} layout="vertical" margin={{ left: 0, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 10 }} />
                    <YAxis type="category" dataKey="stage" tick={{ fontSize: 9 }} width={140}
                      tickFormatter={(v: string) => STAGE_LABELS[v] || v} />
                    <Tooltip formatter={(v: any, name: string) => name === "value" ? formatBDT(v, true) : v} />
                    <Bar dataKey="count" name="Count" fill="#6366f1" radius={[0, 3, 3, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <div className="h-[200px] flex items-center justify-center"><Skeleton className="h-full w-full" /></div>}
            </div>
            <div className="col-span-3 bg-bg-surface border border-border rounded-lg p-4">
              <p className="text-sm font-medium text-text-primary mb-3">Top Vendors by YTD Spend</p>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={(spendByVendor as any[] || []).slice(0, 8)} layout="vertical" margin={{ left: 0, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" tickFormatter={v => formatBDT(v, true)} tick={{ fontSize: 10 }} />
                  <YAxis type="category" dataKey="vendor" tick={{ fontSize: 10 }} width={130} />
                  <Tooltip formatter={(v: any) => formatBDT(v, true)} />
                  <Bar dataKey="spend" fill="#22d3ee" radius={[0, 3, 3, 0]}>
                    {(spendByVendor as any[] || []).slice(0, 8).map((_: any, i: number) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Urgency / risk alerts */}
          {procKpis && (procKpis.high_risk > 0 || procKpis.critical_count > 0) && (
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-red-500/5 border border-red-500/20 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="h-4 w-4 text-red-400" />
                  <p className="text-sm font-medium text-red-400">High / Critical Risk Tenders</p>
                </div>
                <p className="text-3xl font-bold text-red-400">{procKpis.high_risk}</p>
                <p className="text-xs text-muted-foreground mt-1">Require immediate sourcing action</p>
              </div>
              <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="h-4 w-4 text-yellow-400" />
                  <p className="text-sm font-medium text-yellow-400">Critical Urgency Tenders</p>
                </div>
                <p className="text-3xl font-bold text-yellow-400">{procKpis.critical_count}</p>
                <p className="text-xs text-muted-foreground mt-1">Marked critical priority</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Active Tenders tab ─────────────────────────────────────────────────── */}
      {tab === "tenders" && (
        <div className="flex-1 overflow-auto p-4">
          <div className="bg-bg-surface border border-border rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between">
              <p className="text-sm font-medium text-text-primary">
                Active Tenders <span className="text-muted-foreground font-normal">({activeReqs.length})</span>
              </p>
              <p className="text-xs text-muted-foreground">Excludes delivered and closed</p>
            </div>
            <table className="w-full">
              <thead className="border-b border-border">
                <tr>
                  {["Reference", "Title", "Category", "Customer", "Stage", "Required By", "Value", "Buyer", "Risk"].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-2xs font-medium text-muted-foreground uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {activeReqs.filter(r => !search || r.title.toLowerCase().includes(search.toLowerCase())).map(req => (
                  <tr key={req.id} className="border-b border-border hover:bg-bg-elevated cursor-pointer" onClick={() => setSelectedId(req.id)}>
                    <td className="px-4 py-2.5 text-2xs font-mono text-accent">{req.reference}</td>
                    <td className="px-4 py-2.5 text-xs text-text-primary max-w-[180px] truncate">{req.title}</td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{req.item_category}</td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground max-w-[120px] truncate">{req.customer_name}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={req.stage} /></td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{formatDate(req.required_by_date)}</td>
                    <td className="px-4 py-2.5 text-xs font-medium text-text-primary">{formatBDT(req.estimated_value_bdt, true)}</td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{req.buyer_name}</td>
                    <td className="px-4 py-2.5">{req.risk && <RiskBadge risk={req.risk} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {activeReqs.length === 0 && <div className="py-12 text-center text-sm text-muted-foreground">No active tenders</div>}
          </div>
        </div>
      )}

      {/* ── Vendor Database tab ────────────────────────────────────────────────── */}
      {tab === "vendor-db" && (
        <div className="flex-1 overflow-auto p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Input
              placeholder="Search vendors..."
              value={vendorSearch}
              onChange={e => setVendorSearch(e.target.value)}
              icon={<Search className="h-3.5 w-3.5" />}
              className="w-64"
            />
            <Select value={vendorCategory} onValueChange={setVendorCategory} options={VENDOR_CATEGORIES} placeholder="Category" className="w-48" />
            <Button size="sm" variant="ghost" onClick={() => { setVendorSearch(""); setVendorCategory(""); }}>Clear</Button>
          </div>
          <div className="bg-bg-surface border border-border rounded-lg overflow-hidden">
            <table className="w-full">
              <thead className="border-b border-border">
                <tr>{["Vendor", "Category", "Country", "OTD%", "Defect%", "Lead Time", "YTD Spend", "Risk", "Contracts", ""].map(h => (
                  <th key={h} className="px-4 py-2.5 text-left text-2xs font-medium text-muted-foreground uppercase tracking-wide">{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {!vendorList ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i} className="border-b border-border">
                      {Array.from({ length: 10 }).map((_, j) => <td key={j} className="px-4 py-3"><Skeleton className="h-3.5 w-20" /></td>)}
                    </tr>
                  ))
                ) : (vendorList as any[]).map((v: any) => (
                  <tr key={v.id} className="border-b border-border last:border-0 hover:bg-bg-elevated transition-colors">
                    <td className="px-4 py-3">
                      <Link href={`/vendors/${v.id}`} className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-md bg-bg-elevated border border-border flex items-center justify-center">
                          <Package className="h-3.5 w-3.5 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-text-primary hover:text-accent transition-colors">{v.name}</p>
                          {!v.is_approved && <p className="text-2xs text-yellow-400">Not approved</p>}
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-3"><Badge variant="neutral" size="sm">{v.category?.replace(/_/g, " ")}</Badge></td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{v.country}</td>
                    <td className="px-4 py-3">
                      <span className={cn("text-xs font-medium", (v.on_time_delivery_pct || 0) >= 90 ? "text-emerald-400" : "text-yellow-400")}>
                        {v.on_time_delivery_pct?.toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("text-xs font-medium", (v.defect_rate_pct || 0) <= 3 ? "text-emerald-400" : "text-red-400")}>
                        {v.defect_rate_pct?.toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{v.avg_lead_time_days}d</td>
                    <td className="px-4 py-3 text-xs font-medium text-text-primary">{formatBDT(v.total_spend_ytd, true)}</td>
                    <td className="px-4 py-3"><RiskBadge risk={v.overall_risk} /></td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{v.active_contracts}</td>
                    <td className="px-4 py-3">
                      <Link href={`/vendors/${v.id}`}>
                        <Button size="sm" variant="ghost">View 360 →</Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {vendorList && (vendorList as any[]).length === 0 && (
              <div className="py-12 text-center text-sm text-muted-foreground">No vendors found</div>
            )}
          </div>
        </div>
      )}

      {/* ── Vendor Analytics tab ──────────────────────────────────────────────── */}
      {tab === "vendor-analytics" && (
        <div className="flex-1 overflow-auto p-4 space-y-4">
          {vendors && (
            <div className="grid grid-cols-4 gap-3">
              {[
                { label: "Total Vendors", value: String((vendors as any[]).length), icon: <Package className="h-4 w-4" />, color: "" },
                { label: "High Risk", value: String((vendors as any[]).filter((v: any) => v.overall_risk === "high").length), icon: <AlertTriangle className="h-4 w-4" />, color: "text-red-400" },
                { label: "Avg OTD", value: formatPct(((vendors as any[]).reduce((s: number, v: any) => s + v.on_time_delivery_pct, 0) / (vendors as any[]).length)), icon: <CheckCircle className="h-4 w-4" />, color: "text-emerald-400" },
                { label: "Under Threshold OTD", value: String((vendors as any[]).filter((v: any) => v.on_time_delivery_pct < 88).length) + " vendors", icon: <TrendingDown className="h-4 w-4" />, color: "text-yellow-400" },
              ].map(({ label, value, icon, color }) => (
                <div key={label} className="bg-bg-surface border border-border rounded-lg p-4 flex items-center gap-3">
                  <div className="text-muted-foreground">{icon}</div>
                  <div>
                    <p className="text-2xs text-muted-foreground">{label}</p>
                    <p className={cn("text-lg font-semibold mt-0.5", color || "text-text-primary")}>{value}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="grid grid-cols-5 gap-4">
            <div className="col-span-3 bg-bg-surface border border-border rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-border">
                <p className="text-sm font-medium text-text-primary">Vendor Risk Scoreboard</p>
              </div>
              <table className="w-full">
                <thead className="border-b border-border">
                  <tr>{["Vendor", "Category", "Risk", "OTD %", "Defect %", "Lead (d)", "Spend YTD", "Disputes"].map(h => (
                    <th key={h} className="px-3 py-2 text-left text-2xs font-medium text-muted-foreground uppercase tracking-wide">{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {(vendors as any[] || []).sort((a, b) => {
                    const r: Record<string, number> = { high: 0, medium: 1, low: 2 };
                    return (r[a.overall_risk] ?? 1) - (r[b.overall_risk] ?? 1);
                  }).map((v: any) => (
                    <tr key={v.id} className="border-b border-border last:border-0 hover:bg-bg-elevated">
                      <td className="px-3 py-2">
                        <p className="text-xs font-medium text-text-primary truncate max-w-[140px]">{v.name}</p>
                        <p className="text-2xs text-muted-foreground">{v.country}</p>
                      </td>
                      <td className="px-3 py-2 text-2xs text-muted-foreground capitalize">{v.category?.replace(/_/g, " ")}</td>
                      <td className="px-3 py-2"><RiskBadge risk={v.overall_risk} /></td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-1.5">
                          <div className="w-12 h-1 bg-bg-overlay rounded-full overflow-hidden">
                            <div className={cn("h-full rounded-full", v.on_time_delivery_pct >= 92 ? "bg-emerald-500" : v.on_time_delivery_pct >= 85 ? "bg-yellow-500" : "bg-red-500")} style={{ width: `${v.on_time_delivery_pct}%` }} />
                          </div>
                          <span className={cn("text-xs font-medium", v.on_time_delivery_pct >= 92 ? "text-emerald-400" : v.on_time_delivery_pct >= 85 ? "text-yellow-400" : "text-red-400")}>{v.on_time_delivery_pct}%</span>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-xs text-muted-foreground">{v.defect_rate_pct?.toFixed(1)}%</td>
                      <td className="px-3 py-2 text-xs text-muted-foreground">{v.avg_lead_time_days}d</td>
                      <td className="px-3 py-2 text-xs text-text-primary">{formatBDT(v.total_spend_ytd, true)}</td>
                      <td className="px-3 py-2">
                        {v.open_disputes > 0
                          ? <span className="text-xs font-medium text-red-400">{v.open_disputes}</span>
                          : <span className="text-xs text-muted-foreground">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="col-span-2 space-y-4">
              <div className="bg-bg-surface border border-border rounded-lg p-4">
                <p className="text-sm font-medium text-text-primary mb-1">OTD vs Defect Rate</p>
                <p className="text-2xs text-muted-foreground mb-3">Bubble size = annual spend</p>
                <ResponsiveContainer width="100%" height={220}>
                  <ScatterChart margin={{ top: 4, right: 10, bottom: 10, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" dataKey="on_time_delivery_pct" name="OTD %" domain={[75, 100]} tick={{ fontSize: 10 }} label={{ value: "OTD %", position: "insideBottom", offset: -4, fontSize: 10 }} />
                    <YAxis type="number" dataKey="defect_rate_pct" name="Defect %" tick={{ fontSize: 10 }} label={{ value: "Defect %", angle: -90, position: "insideLeft", fontSize: 10 }} />
                    <ZAxis type="number" dataKey="total_spend_ytd" range={[40, 400]} />
                    <Tooltip cursor={{ strokeDasharray: "3 3" }} content={({ payload }) => {
                      if (!payload?.length) return null;
                      const d = payload[0]?.payload;
                      return (
                        <div className="bg-bg-elevated border border-border rounded-lg p-2 text-xs shadow-elevated">
                          <p className="font-medium text-text-primary mb-1">{d?.name}</p>
                          <p className="text-muted-foreground">OTD: {d?.on_time_delivery_pct}%</p>
                          <p className="text-muted-foreground">Defect: {d?.defect_rate_pct?.toFixed(1)}%</p>
                          <p className="text-muted-foreground">Spend: {formatBDT(d?.total_spend_ytd, true)}</p>
                        </div>
                      );
                    }} />
                    <ReferenceLine x={90} stroke="#fbbf24" strokeDasharray="4 4" />
                    <ReferenceLine y={3} stroke="#fbbf24" strokeDasharray="4 4" />
                    <Scatter data={vendors as any[] || []} fill="#6366f1">
                      {(vendors as any[] || []).map((v: any, i: number) => (
                        <Cell key={i} fill={v.overall_risk === "high" ? "#ef4444" : v.overall_risk === "medium" ? "#fbbf24" : "#34d399"} fillOpacity={0.75} />
                      ))}
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
              <div className="bg-bg-surface border border-border rounded-lg p-4">
                <p className="text-sm font-medium text-text-primary mb-3">Risk Distribution</p>
                <ResponsiveContainer width="100%" height={140}>
                  <PieChart>
                    <Pie
                      data={[
                        { name: "Low Risk", value: (vendors as any[] || []).filter((v: any) => v.overall_risk === "low").length },
                        { name: "Medium Risk", value: (vendors as any[] || []).filter((v: any) => v.overall_risk === "medium").length },
                        { name: "High Risk", value: (vendors as any[] || []).filter((v: any) => v.overall_risk === "high").length },
                      ]}
                      dataKey="value" cx="50%" cy="50%" outerRadius={55} innerRadius={30} strokeWidth={0}
                    >
                      <Cell fill="#34d399" /><Cell fill="#fbbf24" /><Cell fill="#ef4444" />
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Spend Cube tab ────────────────────────────────────────────────────── */}
      {tab === "spend-cube" && (
        <div className="flex-1 overflow-auto p-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-bg-surface border border-border rounded-lg p-4">
              <h3 className="text-sm font-medium text-text-primary mb-4">Spend by Vendor (Top 10)</h3>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={(spendByVendor as any[] || []).slice(0, 10)} layout="vertical" margin={{ left: 0, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" tickFormatter={v => formatBDT(v, true)} tick={{ fontSize: 10 }} />
                  <YAxis type="category" dataKey="vendor" tick={{ fontSize: 10 }} width={120} />
                  <Tooltip formatter={(v: any) => formatBDT(v, true)} />
                  <Bar dataKey="spend" fill="#6366f1" radius={[0, 3, 3, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-bg-surface border border-border rounded-lg p-4">
              <h3 className="text-sm font-medium text-text-primary mb-4">Spend by Category</h3>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={spendByCategory} dataKey="value" nameKey="category" cx="50%" cy="50%" outerRadius={100} innerRadius={50} strokeWidth={0}>
                    {(spendByCategory as any[] || []).map((_: any, i: number) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: any) => formatBDT(v, true)} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="bg-bg-surface border border-border rounded-lg p-4">
            <h3 className="text-sm font-medium text-text-primary mb-4">Monthly Spend</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={monthlySpend}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} tickLine={false} />
                <YAxis tickFormatter={v => formatBDT(v, true)} tick={{ fontSize: 10 }} width={60} />
                <Tooltip formatter={(v: any) => formatBDT(v, true)} />
                <Bar dataKey="spend" fill="#6366f1" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* ── Pipeline (Kanban Board) tab ───────────────────────────────────────── */}
      {tab === "pipeline" && (
        <div className="flex-1 overflow-x-auto overflow-y-hidden">
          <div className="flex gap-3 p-4 h-full min-w-max">
            {isLoading ? (
              STAGE_ORDER.slice(0, 6).map(s => (
                <div key={s} className="kanban-column shrink-0"><Skeleton className="h-full rounded-lg" /></div>
              ))
            ) : (
              <DndContext sensors={sensors} collisionDetection={closestCenter}
                onDragStart={(e: DragStartEvent) => setActiveId(Number(e.active.id))}
                onDragEnd={handleDragEnd}>
                {STAGE_ORDER.map(stage => {
                  const items = (filteredBoard[stage] || []) as Requisition[];
                  const totalValue = items.reduce((s, r) => s + (r.estimated_value_bdt || 0), 0);
                  const color = STAGE_COLORS[stage] || "#6366f1";
                  return (
                    <SortableContext key={stage} items={items.map(r => r.id)} strategy={verticalListSortingStrategy} id={stage}>
                      <div className="kanban-column shrink-0 flex flex-col bg-bg-surface rounded-lg border border-border overflow-hidden" style={{ height: "calc(100vh - 120px)" }}>
                        <div className="px-3 py-2 border-b border-border">
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-1.5">
                              <div className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
                              <p className="text-2xs font-medium text-text-secondary truncate">{STAGE_LABELS[stage]}</p>
                            </div>
                            <span className="text-2xs text-muted-foreground bg-bg-elevated rounded px-1.5 py-0.5">{items.length}</span>
                          </div>
                          {totalValue > 0 && <p className="text-2xs text-muted-foreground">{formatBDT(totalValue, true)}</p>}
                        </div>
                        <div className="flex-1 overflow-y-auto scrollbar-thin p-2 space-y-2">
                          {items.map(req => (
                            <RequisitionCard key={req.id} req={req} onClick={() => setSelectedId(req.id)} />
                          ))}
                          {items.length === 0 && (
                            <div className="py-8 text-center"><p className="text-2xs text-muted-foreground">No items</p></div>
                          )}
                        </div>
                      </div>
                    </SortableContext>
                  );
                })}
                <DragOverlay>
                  {activeItem && <RequisitionCard req={activeItem} onClick={() => {}} dragging />}
                </DragOverlay>
              </DndContext>
            )}
          </div>
        </div>
      )}

      {/* ── Cost Model tab ───────────────────────────────────────────────────── */}
      {tab === "cost-model" && (
        <div className="flex-1 overflow-auto p-4">
          <div className="grid grid-cols-5 gap-4 h-full">
            <div className="col-span-2 bg-bg-surface border border-border rounded-lg p-4 space-y-3 overflow-y-auto">
              <h3 className="text-sm font-semibold text-text-primary mb-2">Cost Assumptions</h3>
              {([
                ["raw_materials", "Raw Materials (BDT)"], ["imported_components", "Imported Components (USD)"],
                ["exchange_rate", "Exchange Rate (BDT/USD)"], ["local_components", "Local Components (BDT)"],
                ["freight", "Freight (BDT)"], ["customs_pct", "Customs & Duties (%)"],
                ["engineering_hours", "Engineering Hours"], ["hourly_rate", "Hourly Rate (BDT)"],
                ["labour", "Labour (BDT)"], ["installation", "Installation (BDT)"],
                ["testing_commissioning", "Testing & Commissioning (BDT)"], ["warranty_pct", "Warranty Provision (%)"],
                ["financing_pct", "Financing Cost (%)"], ["contingency_pct", "Contingency (%)"],
                ["target_margin_pct", "Target Gross Margin (%)"],
              ] as [string, string][]).map(([key, label]) => (
                <div key={key}>
                  <label className="block text-2xs text-muted-foreground mb-1">{label}</label>
                  <Input type="number" value={costModel[key as keyof typeof costModel]} onChange={e => setCostModel(m => ({ ...m, [key]: parseFloat(e.target.value) || 0 }))} className="h-7 text-xs font-mono" />
                </div>
              ))}
              <Button className="w-full mt-2" onClick={() => calculateCost(costModel)} loading={costPending}>
                <Calculator className="h-3.5 w-3.5 mr-1.5" />Calculate
              </Button>
            </div>
            <div className="col-span-3 space-y-4 overflow-y-auto">
              {costResult ? (
                <>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: "Worst Case", value: costResult.bid_price_worst, sub: "5% below base", cls: "border-red-500/20" },
                      { label: "Base Case", value: costResult.bid_price_base, sub: "Recommended", cls: "border-accent/30 bg-accent/5" },
                      { label: "Best Case", value: costResult.bid_price_best, sub: "5% above base", cls: "border-emerald-500/20" },
                    ].map(({ label, value, sub, cls }) => (
                      <div key={label} className={cn("p-4 rounded-lg border bg-bg-surface", cls)}>
                        <p className="text-xs text-muted-foreground">{label}</p>
                        <p className="text-xl font-bold text-text-primary mt-1">{formatBDT(value, true)}</p>
                        <p className="text-2xs text-muted-foreground mt-0.5">{sub}</p>
                      </div>
                    ))}
                  </div>
                  <div className="bg-bg-surface border border-border rounded-lg p-4">
                    <h3 className="text-sm font-medium text-text-primary mb-3">Cost Summary</h3>
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        ["Total Cost", formatBDT(costResult.total_cost, true)],
                        ["Gross Profit", formatBDT(costResult.gross_profit, true)],
                        ["Gross Margin", formatPct(costResult.gross_margin_pct)],
                        ["Break-Even", formatBDT(costResult.break_even_price, true)],
                        ["Working Capital", formatBDT(costResult.working_capital_bdt, true)],
                        ["Bid Price", formatBDT(costResult.bid_price_base, true)],
                      ].map(([label, value]) => (
                        <div key={label} className="bg-bg-elevated rounded-md p-3">
                          <p className="text-2xs text-muted-foreground">{label}</p>
                          <p className="text-sm font-semibold text-text-primary mt-0.5">{value}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-bg-surface border border-border rounded-lg p-4">
                    <h3 className="text-sm font-medium text-text-primary mb-3">Cost Breakdown</h3>
                    {Object.entries(costResult.breakdown).map(([key, value]) => {
                      const label = key.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
                      const pct = (Number(value) / costResult.total_cost) * 100;
                      return (
                        <div key={key} className="flex items-center gap-3 mb-2">
                          <span className="text-xs text-text-secondary w-44 shrink-0">{label}</span>
                          <div className="flex-1 h-1.5 bg-bg-overlay rounded-full overflow-hidden">
                            <div className="h-full bg-accent rounded-full" style={{ width: `${Math.min(100, pct)}%` }} />
                          </div>
                          <span className="text-xs font-medium text-text-primary w-20 text-right">{formatBDT(Number(value), true)}</span>
                          <span className="text-2xs text-muted-foreground w-10 text-right">{pct.toFixed(1)}%</span>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="h-[500px] flex items-center justify-center bg-bg-surface border border-border rounded-lg">
                  <div className="text-center">
                    <Calculator className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm font-medium text-text-primary mb-1">Interactive Cost Model</p>
                    <p className="text-xs text-muted-foreground max-w-xs">Adjust assumptions and click Calculate to see bid price, margin and working capital requirements.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Demand Forecasting tab ───────────────────────────────────────────── */}
      {tab === "demand" && (
        <div className="flex-1 overflow-auto p-4 space-y-4">
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Products with Shortage", value: forecastItems.shortage.length, icon: <AlertTriangle className="h-4 w-4" />, color: "text-red-400", border: "border-red-500/20" },
              { label: "Products with Surplus", value: forecastItems.surplus.length, icon: <TrendingUp className="h-4 w-4" />, color: "text-yellow-400", border: "border-yellow-500/20" },
              { label: "Balanced Products", value: forecastItems.balanced.length, icon: <CheckCircle className="h-4 w-4" />, color: "text-emerald-400", border: "border-emerald-500/20" },
            ].map(({ label, value, icon, color, border }) => (
              <div key={label} className={cn("bg-bg-surface border rounded-lg p-4 flex items-center gap-3", border)}>
                <div className={color}>{icon}</div>
                <div>
                  <p className="text-2xs text-muted-foreground">{label}</p>
                  <p className={cn("text-2xl font-bold mt-0.5", color)}>{value}</p>
                </div>
              </div>
            ))}
          </div>
          {forecastItems.shortage.length > 0 && (
            <div className="bg-bg-surface border border-border rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-border flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-red-400" />
                <p className="text-sm font-medium text-text-primary">Shortage Alerts — Procurement Action Required</p>
              </div>
              <table className="w-full">
                <thead className="border-b border-border">
                  <tr>{["Product", "Forecast Qty", "Available Stock", "Shortage", "Suggested Order", "Reorder By", "Action"].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-2xs font-medium text-muted-foreground uppercase tracking-wide">{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {forecastItems.shortage.map((item: any) => (
                    <tr key={item.product_id} className="border-b border-border last:border-0 hover:bg-bg-elevated">
                      <td className="px-4 py-2.5 text-xs font-medium text-text-primary">{item.product_name}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{item.forecast_quantity?.toFixed(0)}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{item.available_stock?.toFixed(0)}</td>
                      <td className="px-4 py-2.5"><span className="text-xs font-semibold text-red-400">−{item.expected_shortage?.toFixed(0)}</span></td>
                      <td className="px-4 py-2.5 text-xs font-medium text-text-primary">{item.suggested_order_quantity?.toFixed(0)} {item.unit || "units"}</td>
                      <td className="px-4 py-2.5 text-xs text-yellow-400">{item.suggested_reorder_date ? formatDate(item.suggested_reorder_date) : "Immediate"}</td>
                      <td className="px-4 py-2.5">
                        <Button size="sm" variant="outline" className="h-6 text-2xs px-2">
                          <ShoppingCart className="h-3 w-3 mr-1" />Raise PO
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {forecastItems.shortage.length > 0 && (
            <div className="bg-bg-surface border border-border rounded-lg p-4">
              <p className="text-sm font-medium text-text-primary mb-3">Shortage by Product</p>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={forecastItems.shortage.slice(0, 12)} layout="vertical" margin={{ left: 0, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 10 }} />
                  <YAxis type="category" dataKey="product_name" tick={{ fontSize: 10 }} width={160} />
                  <Tooltip />
                  <Bar dataKey="expected_shortage" name="Shortage" fill="#ef4444" radius={[0, 3, 3, 0]} />
                  <Bar dataKey="suggested_order_quantity" name="Suggested Order" fill="#6366f1" radius={[0, 3, 3, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          {forecastItems.surplus.length > 0 && (
            <div className="bg-bg-surface border border-border rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-border flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-yellow-400" />
                <p className="text-sm font-medium text-text-primary">Surplus Stock — Consider Deferring Orders</p>
              </div>
              <table className="w-full">
                <thead className="border-b border-border">
                  <tr>{["Product", "Available Stock", "Forecast Demand", "Surplus", "Recommendation"].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-2xs font-medium text-muted-foreground uppercase tracking-wide">{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {forecastItems.surplus.map((item: any) => (
                    <tr key={item.product_id} className="border-b border-border last:border-0 hover:bg-bg-elevated">
                      <td className="px-4 py-2.5 text-xs font-medium text-text-primary">{item.product_name}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{item.available_stock?.toFixed(0)}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{item.forecast_quantity?.toFixed(0)}</td>
                      <td className="px-4 py-2.5 text-xs font-semibold text-yellow-400">+{item.expected_surplus?.toFixed(0)}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">Defer next PO by 2–4 weeks</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {selectedId && <RequisitionDrawer id={selectedId} onClose={() => setSelectedId(null)} />}
    </div>
  );
}
