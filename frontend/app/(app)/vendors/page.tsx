"use client";
import { useQuery } from "@tanstack/react-query";
import { vendorsApi } from "@/lib/api";
import { formatBDT, cn } from "@/lib/utils";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Badge, RiskBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Search, Package } from "lucide-react";
import Link from "next/link";
import type { Vendor } from "@/types";

const CATEGORIES = [
  { value: "", label: "All Categories" },
  { value: "gas_supplier", label: "Gas Supplier" },
  { value: "equipment_manufacturer", label: "Equipment Manufacturer" },
  { value: "component_supplier", label: "Component Supplier" },
  { value: "engineering_contractor", label: "Engineering Contractor" },
  { value: "logistics", label: "Logistics" },
];

export default function VendorsPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["vendors", { search, category }],
    queryFn: () => vendorsApi.list({ search: search || undefined, category: category || undefined }),
  });

  const vendors = (data as Vendor[]) || [];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-text-primary">Vendors</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Approved vendor directory and performance</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Input placeholder="Search vendors..." value={search} onChange={e => setSearch(e.target.value)} icon={<Search className="h-3.5 w-3.5" />} className="w-64" />
        <Select value={category} onValueChange={setCategory} options={CATEGORIES} placeholder="Category" className="w-48" />
        <Button size="sm" variant="ghost" onClick={() => { setSearch(""); setCategory(""); }}>Clear</Button>
      </div>

      <div className="bg-bg-surface border border-border rounded-lg overflow-hidden">
        <table className="w-full">
          <thead className="border-b border-border">
            <tr>{["Vendor", "Category", "Country", "OTD%", "Defect%", "Lead Time", "YTD Spend", "Risk", "Contracts", ""].map(h => (
              <th key={h} className="px-4 py-2.5 text-left text-2xs font-medium text-muted-foreground uppercase tracking-wide">{h}</th>
            ))}</tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <tr key={i} className="border-b border-border">
                  {Array.from({ length: 10 }).map((_, j) => <td key={j} className="px-4 py-3"><Skeleton className="h-3.5 w-20" /></td>)}
                </tr>
              ))
            ) : (
              vendors.map(v => (
                <tr key={v.id} className="border-b border-border last:border-0 hover:bg-bg-elevated cursor-pointer transition-colors">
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
              ))
            )}
          </tbody>
        </table>
        {!isLoading && vendors.length === 0 && <div className="py-12 text-center text-sm text-muted-foreground">No vendors found</div>}
      </div>
    </div>
  );
}
