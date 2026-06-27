"use client";
import { useQuery } from "@tanstack/react-query";
import { forecastingApi } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useState, useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { TrendingUp, TrendingDown, Minus, AlertTriangle, ChevronRight, Package } from "lucide-react";

interface ForecastRecord {
  product_id: number;
  product_name: string;
  period_month: string;
  forecast_quantity: number;
  lower_bound: number;
  upper_bound: number;
  available_stock: number;
  open_po_quantity: number;
  expected_shortage: number;
  expected_surplus: number;
  suggested_reorder_date: string | null;
  suggested_order_quantity: number;
}

interface HistoryRecord {
  product_id: number;
  period_month: string;
  quantity: number;
}

interface ProductSummary {
  product_id: number;
  product_name: string;
  forecasts: (ForecastRecord & { month_label: string })[];
  next_month_qty: number;
  avg_forecast: number;
  has_shortage: boolean;
  has_surplus: boolean;
  status: "shortage" | "surplus" | "normal";
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-bg-overlay border border-border rounded-lg p-3 text-xs space-y-1 shadow-xl">
      <p className="font-medium text-text-primary">{label}</p>
      {payload.map((p: any) => (
        <div key={p.name} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color || "hsl(var(--accent))" }} />
          <span className="text-text-secondary">{p.name}:</span>
          <span className="font-medium text-text-primary">{typeof p.value === "number" ? p.value.toFixed(0) : p.value}</span>
        </div>
      ))}
    </div>
  );
}

function StatusBadge({ product }: { product: ProductSummary }) {
  if (product.has_shortage) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-2xs font-medium bg-red-500/10 text-red-400 border border-red-500/20">
        <AlertTriangle className="h-2.5 w-2.5" /> Shortage
      </span>
    );
  }
  if (product.has_surplus) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-2xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
        <TrendingUp className="h-2.5 w-2.5" /> Surplus
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-2xs font-medium bg-bg-elevated text-muted-foreground border border-border">
      <Minus className="h-2.5 w-2.5" /> Normal
    </span>
  );
}

export default function ForecastingPage() {
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const { data: rawForecast, isLoading } = useQuery({
    queryKey: ["forecast-demand"],
    queryFn: () => forecastingApi.demand(),
  });

  const { data: rawSummary } = useQuery({
    queryKey: ["forecast-summary"],
    queryFn: () => forecastingApi.summary(),
  });

  const { data: rawHistory } = useQuery({
    queryKey: ["forecast-history", selectedId],
    queryFn: () => forecastingApi.history({ product_id: selectedId, months: 18 }),
    enabled: !!selectedId,
  });

  const summary: any = rawSummary || {};

  // Group forecasts by product
  const products = useMemo<ProductSummary[]>(() => {
    const records: ForecastRecord[] = (rawForecast as ForecastRecord[]) || [];
    const map = new Map<number, ForecastRecord[]>();
    for (const r of records) {
      if (!map.has(r.product_id)) map.set(r.product_id, []);
      map.get(r.product_id)!.push(r);
    }
    return Array.from(map.entries()).map(([product_id, recs]) => {
      const sorted = [...recs].sort((a, b) => a.period_month.localeCompare(b.period_month));
      const forecasts = sorted.map(r => ({
        ...r,
        month_label: r.period_month?.slice(0, 7) || "",
      }));
      const next = forecasts[0];
      const avg = forecasts.reduce((s, f) => s + f.forecast_quantity, 0) / (forecasts.length || 1);
      const has_shortage = forecasts.some(f => f.expected_shortage > 0);
      const has_surplus = !has_shortage && forecasts.some(f => f.expected_surplus > 0);
      return {
        product_id,
        product_name: recs[0].product_name,
        forecasts,
        next_month_qty: next?.forecast_quantity || 0,
        avg_forecast: avg,
        has_shortage,
        has_surplus,
        status: has_shortage ? "shortage" : has_surplus ? "surplus" : "normal",
      } as ProductSummary;
    }).sort((a, b) => (b.has_shortage ? 1 : 0) - (a.has_shortage ? 1 : 0));
  }, [rawForecast]);

  const selectedProduct = products.find(p => p.product_id === selectedId);

  const historyChart = useMemo(() => {
    const records: HistoryRecord[] = (rawHistory as HistoryRecord[]) || [];
    return records.map(r => ({
      month_label: r.period_month?.slice(0, 7) || "",
      quantity: r.quantity,
    }));
  }, [rawHistory]);

  const shortageCount = products.filter(p => p.has_shortage).length;
  const surplusCount = products.filter(p => p.has_surplus).length;

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-text-primary">Demand Forecasting</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Exponential smoothing forecast — select a product to see its detail</p>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "Products Tracked", value: summary.total_forecasted_products || products.length },
          { label: "Shortage Alerts", value: shortageCount, alert: shortageCount > 0 },
          { label: "Surplus Items", value: surplusCount },
          { label: "Status", value: shortageCount === 0 ? "Healthy" : "Action Required", alert: shortageCount > 0 },
        ].map(({ label, value, alert }) => (
          <div key={label} className={cn("p-4 rounded-lg border bg-bg-surface", alert ? "border-red-500/30" : "border-border")}>
            <p className="text-2xs text-muted-foreground mb-1">{label}</p>
            <p className={cn("text-2xl font-bold", alert ? "text-red-400" : "text-text-primary")}>{value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-5 gap-4 min-h-[500px]">
        {/* Product list */}
        <div className="col-span-2 bg-bg-surface border border-border rounded-lg flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-border shrink-0">
            <p className="text-xs font-medium text-text-primary">Products</p>
          </div>
          <div className="flex-1 overflow-auto">
            {isLoading ? (
              Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="px-4 py-3 border-b border-border flex items-center gap-3">
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-5 w-16 ml-auto rounded-full" />
                </div>
              ))
            ) : products.length === 0 ? (
              <div className="py-12 text-center">
                <Package className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">No forecast data available</p>
              </div>
            ) : (
              products.map(p => (
                <div
                  key={p.product_id}
                  className={cn(
                    "px-4 py-3 border-b border-border last:border-0 flex items-center gap-3 cursor-pointer hover:bg-bg-elevated transition-colors",
                    selectedId === p.product_id && "bg-bg-elevated border-l-2 border-l-accent pl-3.5"
                  )}
                  onClick={() => setSelectedId(p.product_id)}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-text-primary truncate">{p.product_name}</p>
                    <p className="text-2xs text-muted-foreground mt-0.5">{p.forecasts.length} months · avg {p.avg_forecast.toFixed(0)} units</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right">
                      <p className="text-xs font-semibold text-text-primary">{p.next_month_qty.toFixed(0)}</p>
                      <p className="text-2xs text-muted-foreground">next mo.</p>
                    </div>
                    <StatusBadge product={p} />
                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Detail panel */}
        <div className="col-span-3 space-y-4">
          {selectedProduct ? (
            <>
              {/* Forecast chart */}
              <div className="bg-bg-surface border border-border rounded-lg p-4">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-semibold text-text-primary">{selectedProduct.product_name}</h3>
                    <p className="text-xs text-muted-foreground">{selectedProduct.forecasts.length}-month forward forecast</p>
                  </div>
                  <StatusBadge product={selectedProduct} />
                </div>

                <div className="grid grid-cols-3 gap-3 mb-4">
                  {[
                    { label: "Next Month", value: selectedProduct.next_month_qty.toFixed(0) },
                    { label: "Avg Forecast", value: selectedProduct.avg_forecast.toFixed(0) },
                    { label: "Stock Available", value: selectedProduct.forecasts[0]?.available_stock.toFixed(0) || "—" },
                  ].map(({ label, value }) => (
                    <div key={label} className="bg-bg-elevated rounded-md p-3">
                      <p className="text-2xs text-muted-foreground">{label}</p>
                      <p className="text-xl font-bold text-text-primary">{value}</p>
                    </div>
                  ))}
                </div>

                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={selectedProduct.forecasts} barSize={24}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="month_label" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} width={35} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="upper_bound" name="Upper" fill="hsl(var(--accent))" fillOpacity={0.15} radius={[3, 3, 0, 0]} stackId="a" />
                    <Bar dataKey="forecast_quantity" name="Forecast" fill="hsl(var(--accent))" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="lower_bound" name="Lower" fill="hsl(var(--accent))" fillOpacity={0.15} radius={[3, 3, 0, 0]} stackId="b" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Shortage / Reorder detail */}
              {(selectedProduct.has_shortage || selectedProduct.forecasts[0]?.suggested_order_quantity > 0) && (
                <div className={cn("rounded-lg border p-4", selectedProduct.has_shortage ? "bg-red-500/5 border-red-500/20" : "bg-bg-surface border-border")}>
                  <div className="flex items-center gap-2 mb-3">
                    {selectedProduct.has_shortage && <AlertTriangle className="h-4 w-4 text-red-400" />}
                    <p className={cn("text-sm font-medium", selectedProduct.has_shortage ? "text-red-400" : "text-text-primary")}>
                      {selectedProduct.has_shortage ? "Shortage Risk" : "Procurement Recommendation"}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {selectedProduct.forecasts.filter(f => f.expected_shortage > 0 || f.suggested_order_quantity > 0).map(f => (
                      <div key={f.period_month} className="bg-bg-surface rounded-md p-3">
                        <p className="text-2xs text-muted-foreground">{f.month_label}</p>
                        {f.expected_shortage > 0 && <p className="text-xs text-red-400 mt-1">Shortage: {f.expected_shortage.toFixed(0)} units</p>}
                        {f.suggested_order_quantity > 0 && <p className="text-xs text-text-primary">Reorder: {f.suggested_order_quantity.toFixed(0)} units</p>}
                        {f.suggested_reorder_date && <p className="text-2xs text-muted-foreground">By {f.suggested_reorder_date}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 12-month history */}
              {historyChart.length > 0 && (
                <div className="bg-bg-surface border border-border rounded-lg p-4">
                  <p className="text-xs font-medium text-text-primary mb-3">Historical Demand (18 months)</p>
                  <ResponsiveContainer width="100%" height={150}>
                    <AreaChart data={historyChart}>
                      <defs>
                        <linearGradient id="histGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--accent))" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="hsl(var(--accent))" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis dataKey="month_label" tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} interval={2} />
                      <YAxis tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} width={32} />
                      <Tooltip content={<CustomTooltip />} />
                      <Area type="monotone" dataKey="quantity" name="Actual Demand" stroke="hsl(var(--accent))" fill="url(#histGrad)" strokeWidth={2} dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </>
          ) : (
            <div className="h-full bg-bg-surface border border-border rounded-lg flex items-center justify-center">
              <div className="text-center">
                <TrendingUp className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm font-medium text-text-primary mb-1">Select a product</p>
                <p className="text-xs text-muted-foreground">Click any product to view its forecast and historical demand.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Shortage summary cards */}
      {products.filter(p => p.has_shortage).length > 0 && (
        <div className="bg-red-500/5 border border-red-500/20 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="h-4 w-4 text-red-400" />
            <p className="text-sm font-medium text-red-400">Products Requiring Immediate Action</p>
          </div>
          <div className="grid grid-cols-4 gap-3">
            {products.filter(p => p.has_shortage).map(p => (
              <button
                key={p.product_id}
                className="text-left bg-bg-surface rounded-md p-3 border border-red-500/10 hover:border-red-500/30 transition-colors"
                onClick={() => setSelectedId(p.product_id)}
              >
                <p className="text-xs font-medium text-text-primary truncate">{p.product_name}</p>
                <p className="text-2xs text-red-400 mt-1">Next month: {p.next_month_qty.toFixed(0)} units</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
