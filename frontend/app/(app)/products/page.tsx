"use client";
import { useQuery, useMutation } from "@tanstack/react-query";
import { productsApi } from "@/lib/api";
import { formatBDT, formatPct, cn } from "@/lib/utils";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Package, Calculator, AlertCircle } from "lucide-react";
import type { Product } from "@/types";
import toast from "react-hot-toast";

const PRODUCT_TYPES = [
  { value: "", label: "All Types" },
  { value: "gas", label: "Gas" },
  { value: "cylinder", label: "Cylinder" },
  { value: "equipment", label: "Equipment" },
  { value: "component", label: "Component" },
  { value: "engineering_service", label: "Engineering Service" },
  { value: "mgpl_project", label: "MGPL Project" },
  { value: "asu_project", label: "ASU Project" },
];

const DEFAULT_COST_MODEL = {
  raw_materials: 500000,
  imported_components: 5000,
  local_components: 200000,
  exchange_rate: 110,
  freight: 50000,
  customs_pct: 5,
  engineering_hours: 80,
  hourly_rate: 2500,
  labour: 150000,
  installation: 80000,
  testing_commissioning: 40000,
  warranty_pct: 2,
  financing_pct: 1.5,
  contingency_pct: 5,
  target_margin_pct: 28,
};

function CostModelCalculator() {
  const [model, setModel] = useState(DEFAULT_COST_MODEL);
  const { mutate: calculate, data: result, isPending } = useMutation({
    mutationFn: () => productsApi.costModel(model),
    onError: () => toast.error("Calculation failed"),
  });

  const update = (key: string, value: string) => setModel(m => ({ ...m, [key]: parseFloat(value) || 0 }));

  const fields = [
    { key: "raw_materials", label: "Raw Materials (BDT)" },
    { key: "imported_components", label: "Imported Components (USD)" },
    { key: "exchange_rate", label: "Exchange Rate (BDT/USD)" },
    { key: "local_components", label: "Local Components (BDT)" },
    { key: "freight", label: "Freight (BDT)" },
    { key: "customs_pct", label: "Customs & Duties (%)" },
    { key: "engineering_hours", label: "Engineering Hours" },
    { key: "hourly_rate", label: "Hourly Rate (BDT)" },
    { key: "labour", label: "Labour (BDT)" },
    { key: "installation", label: "Installation (BDT)" },
    { key: "testing_commissioning", label: "Testing & Commissioning (BDT)" },
    { key: "warranty_pct", label: "Warranty Provision (%)" },
    { key: "financing_pct", label: "Financing Cost (%)" },
    { key: "contingency_pct", label: "Contingency (%)" },
    { key: "target_margin_pct", label: "Target Gross Margin (%)" },
  ];

  return (
    <div className="grid grid-cols-5 gap-4 h-full">
      {/* Inputs */}
      <div className="col-span-2 bg-bg-surface border border-border rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-semibold text-text-primary mb-4">Cost Assumptions</h3>
        {fields.map(({ key, label }) => (
          <div key={key}>
            <label className="block text-2xs text-muted-foreground mb-1">{label}</label>
            <Input
              type="number"
              value={model[key as keyof typeof model]}
              onChange={e => update(key, e.target.value)}
              className="h-7 text-xs font-mono"
            />
          </div>
        ))}
        <Button className="w-full mt-2" onClick={() => calculate()} loading={isPending}>
          <Calculator className="h-3.5 w-3.5 mr-1.5" />
          Calculate
        </Button>
      </div>

      {/* Results */}
      <div className="col-span-3 space-y-4">
        {result ? (
          <>
            {/* Case comparison */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Worst Case", value: result.bid_price_worst, sub: "5% below base", color: "border-red-500/20" },
                { label: "Base Case", value: result.bid_price_base, sub: "Recommended", color: "border-accent/30 bg-accent/5" },
                { label: "Best Case", value: result.bid_price_best, sub: "5% above base", color: "border-emerald-500/20" },
              ].map(({ label, value, sub, color }) => (
                <div key={label} className={cn("p-4 rounded-lg border bg-bg-surface", color)}>
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="text-xl font-bold text-text-primary mt-1">{formatBDT(value, true)}</p>
                  <p className="text-2xs text-muted-foreground mt-0.5">{sub}</p>
                </div>
              ))}
            </div>

            {/* Key metrics */}
            <div className="bg-bg-surface border border-border rounded-lg p-4">
              <h3 className="text-sm font-medium text-text-primary mb-3">Cost Summary</h3>
              <div className="grid grid-cols-3 gap-4">
                {[
                  ["Total Cost", formatBDT(result.total_cost, true)],
                  ["Gross Profit", formatBDT(result.gross_profit, true)],
                  ["Gross Margin", formatPct(result.gross_margin_pct)],
                  ["Break-Even", formatBDT(result.break_even_price, true)],
                  ["Working Capital", formatBDT(result.working_capital_bdt, true)],
                  ["Bid Price", formatBDT(result.bid_price_base, true)],
                ].map(([label, value]) => (
                  <div key={label} className="bg-bg-elevated rounded-md p-3">
                    <p className="text-2xs text-muted-foreground">{label}</p>
                    <p className="text-sm font-semibold text-text-primary mt-0.5">{value}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Breakdown */}
            <div className="bg-bg-surface border border-border rounded-lg p-4">
              <h3 className="text-sm font-medium text-text-primary mb-3">Cost Breakdown</h3>
              {Object.entries(result.breakdown).map(([key, value]) => {
                const label = key.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
                const pct = (Number(value) / result.total_cost) * 100;
                return (
                  <div key={key} className="flex items-center gap-3 mb-2">
                    <span className="text-xs text-text-secondary w-48">{label}</span>
                    <div className="flex-1 h-1.5 bg-bg-overlay rounded-full overflow-hidden">
                      <div className="h-full bg-accent rounded-full" style={{ width: `${Math.min(100, pct)}%` }} />
                    </div>
                    <span className="text-xs text-text-primary w-20 text-right font-medium">{formatBDT(Number(value), true)}</span>
                    <span className="text-2xs text-muted-foreground w-10 text-right">{pct.toFixed(1)}%</span>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="h-full flex items-center justify-center bg-bg-surface border border-border rounded-lg">
            <div className="text-center">
              <Calculator className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm font-medium text-text-primary mb-1">Interactive Cost Model</p>
              <p className="text-xs text-muted-foreground max-w-xs">Adjust the assumptions and click Calculate to see bid price, margin and working capital requirements.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProductsPage() {
  const [search, setSearch] = useState("");
  const [productType, setProductType] = useState("");
  const [tab, setTab] = useState("catalogue");

  const { data, isLoading } = useQuery({
    queryKey: ["products", { search, productType }],
    queryFn: () => productsApi.list({ search: search || undefined, product_type: productType || undefined }),
    enabled: tab === "catalogue",
  });

  const products = (data as Product[]) || [];

  return (
    <div className="p-6 h-full space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-text-primary">Products & Costing</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Product catalogue and interactive cost model</p>
        </div>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="catalogue">Catalogue</TabsTrigger>
            <TabsTrigger value="cost-model">Cost Model</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {tab === "catalogue" && (
        <>
          <div className="flex items-center gap-2">
            <Input placeholder="Search products..." value={search} onChange={e => setSearch(e.target.value)} icon={<Search className="h-3.5 w-3.5" />} className="w-64" />
            <Select value={productType} onValueChange={setProductType} options={PRODUCT_TYPES} placeholder="Type" className="w-44" />
            <Button size="sm" variant="ghost" onClick={() => { setSearch(""); setProductType(""); }}>Clear</Button>
          </div>

          <div className="bg-bg-surface border border-border rounded-lg overflow-hidden">
            <table className="w-full">
              <thead className="border-b border-border">
                <tr>{["SKU", "Product", "Family", "Type", "Unit", "Base Price", "Cost", "Margin", "Stock", "Status"].map(h => (
                  <th key={h} className="px-4 py-2.5 text-left text-2xs font-medium text-muted-foreground uppercase tracking-wide">{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 10 }).map((_, i) => (
                    <tr key={i} className="border-b border-border">
                      {Array.from({ length: 10 }).map((_, j) => <td key={j} className="px-4 py-2.5"><Skeleton className="h-3.5 w-16" /></td>)}
                    </tr>
                  ))
                ) : (
                  products.map(p => (
                    <tr key={p.id} className="border-b border-border last:border-0 hover:bg-bg-elevated">
                      <td className="px-4 py-2.5 text-2xs font-mono text-muted-foreground">{p.sku}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <Package className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          <p className="text-xs font-medium text-text-primary">{p.name}</p>
                        </div>
                      </td>
                      <td className="px-4 py-2.5"><Badge variant="neutral" size="sm">{p.family_name}</Badge></td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground capitalize">{p.product_type}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{p.unit}</td>
                      <td className="px-4 py-2.5 text-xs font-medium text-text-primary">{formatBDT(p.base_price, true)}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{formatBDT(p.cost, true)}</td>
                      <td className="px-4 py-2.5">
                        <span className={cn("text-xs font-medium", p.margin_pct >= 30 ? "text-emerald-400" : p.margin_pct >= 20 ? "text-yellow-400" : "text-red-400")}>
                          {p.margin_pct?.toFixed(1)}%
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-1">
                          {p.current_stock <= p.reorder_point && p.reorder_point > 0 && (
                            <AlertCircle className="h-3 w-3 text-yellow-400" />
                          )}
                          <span className={cn("text-xs", p.current_stock <= p.reorder_point && p.reorder_point > 0 ? "text-yellow-400" : "text-muted-foreground")}>
                            {p.current_stock}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge variant={p.is_imported ? "warning" : "neutral"} size="sm">
                          {p.is_imported ? "Imported" : "Local"}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            {!isLoading && products.length === 0 && <div className="py-12 text-center text-sm text-muted-foreground">No products found</div>}
          </div>
        </>
      )}

      {tab === "cost-model" && (
        <div className="h-[calc(100vh-180px)]">
          <CostModelCalculator />
        </div>
      )}
    </div>
  );
}
