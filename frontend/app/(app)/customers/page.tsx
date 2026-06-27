"use client";
import { useQuery } from "@tanstack/react-query";
import { customersApi } from "@/lib/api";
import { formatBDT, formatPct, cn } from "@/lib/utils";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Search, AlertTriangle, Filter, ArrowUpRight } from "lucide-react";
import type { Customer } from "@/types";
import Link from "next/link";

const SEGMENTS = [
  { value: "", label: "All Segments" },
  { value: "hospital", label: "Hospital" },
  { value: "industrial", label: "Industrial" },
  { value: "pharmaceutical", label: "Pharmaceutical" },
  { value: "government", label: "Government" },
  { value: "engineering", label: "Engineering" },
];

const CREDIT_STATUSES = [
  { value: "", label: "All Credit Status" },
  { value: "good", label: "Good" },
  { value: "watch", label: "Watch" },
  { value: "hold", label: "Hold" },
  { value: "blocked", label: "Blocked" },
];

function HealthBar({ score }: { score: number }) {
  const color = score >= 80 ? "#34d399" : score >= 60 ? "#fbbf24" : "#f87171";
  return (
    <div className="flex items-center gap-2">
      <div className="w-16 h-1.5 bg-bg-overlay rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${score}%`, background: color }} />
      </div>
      <span className="text-2xs text-muted-foreground">{Math.round(score)}</span>
    </div>
  );
}

export default function CustomersPage() {
  const [search, setSearch] = useState("");
  const [segment, setSegment] = useState("");
  const [creditStatus, setCreditStatus] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["customers", { search, segment, creditStatus, page }],
    queryFn: () => customersApi.list({ search, segment: segment || undefined, credit_status: creditStatus || undefined, page, page_size: 25 }),
  });

  const customers = data as Customer[] || [];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-text-primary">Customers</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Customer directory and 360° profiles</p>
        </div>
        <Button size="sm">
          <ArrowUpRight className="h-3.5 w-3.5 mr-1.5" /> Export
        </Button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2">
        <Input placeholder="Search customers..." value={search} onChange={e => setSearch(e.target.value)} icon={<Search className="h-3.5 w-3.5" />} className="w-64" />
        <Select value={segment} onValueChange={setSegment} options={SEGMENTS} placeholder="Segment" className="w-40" />
        <Select value={creditStatus} onValueChange={setCreditStatus} options={CREDIT_STATUSES} placeholder="Credit Status" className="w-44" />
        <Button size="sm" variant="ghost" onClick={() => { setSearch(""); setSegment(""); setCreditStatus(""); }}>Clear</Button>
      </div>

      {/* Table */}
      <div className="bg-bg-surface border border-border rounded-lg overflow-hidden">
        <table className="w-full">
          <thead className="border-b border-border">
            <tr>
              {["Customer", "Segment", "City", "Credit Status", "Health", "Lifetime Revenue", "Outstanding", "Overdue", "Owner", ""].map(h => (
                <th key={h} className="px-4 py-2.5 text-left text-2xs font-medium text-muted-foreground uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <tr key={i} className="border-b border-border">
                  {Array.from({ length: 9 }).map((_, j) => (
                    <td key={j} className="px-4 py-3"><Skeleton className="h-3.5 w-20" /></td>
                  ))}
                </tr>
              ))
            ) : (
              customers.map(c => (
                <tr
                  key={c.id}
                  className="border-b border-border last:border-0 hover:bg-bg-elevated cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3">
                    <Link href={`/customers/${c.id}`} className="block">
                      <p className="text-sm font-medium text-text-primary hover:text-accent transition-colors">{c.name}</p>
                      {c.overdue_balance > 0 && (
                        <div className="flex items-center gap-1 mt-0.5">
                          <AlertTriangle className="h-3 w-3 text-red-400" />
                          <span className="text-2xs text-red-400">Overdue balance</span>
                        </div>
                      )}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="neutral" size="sm">{c.segment}</Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{c.city}</td>
                  <td className="px-4 py-3"><StatusBadge status={c.credit_status || "good"} /></td>
                  <td className="px-4 py-3"><HealthBar score={c.health_score} /></td>
                  <td className="px-4 py-3 text-xs font-medium text-text-primary">{formatBDT(c.lifetime_revenue, true)}</td>
                  <td className="px-4 py-3 text-xs text-text-primary">{formatBDT(c.outstanding_balance, true)}</td>
                  <td className="px-4 py-3">
                    <span className={cn("text-xs font-medium", c.overdue_balance > 0 ? "text-red-400" : "text-muted-foreground")}>
                      {c.overdue_balance > 0 ? formatBDT(c.overdue_balance, true) : "—"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{c.relationship_owner_name}</td>
                  <td className="px-4 py-3">
                    <Link href={`/customers/${c.id}`}>
                      <Button size="sm" variant="ghost">View →</Button>
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {!isLoading && customers.length === 0 && (
          <div className="py-16 text-center">
            <p className="text-sm text-muted-foreground">No customers found</p>
          </div>
        )}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">Showing page {page}</p>
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="outline" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Previous</Button>
          <Button size="sm" variant="outline" onClick={() => setPage(p => p + 1)} disabled={customers.length < 25}>Next</Button>
        </div>
      </div>
    </div>
  );
}
