"use client";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

interface ChartCardProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  loading?: boolean;
  className?: string;
  action?: React.ReactNode;
  height?: number;
}

export function ChartCard({ title, subtitle, children, loading, className, action, height = 240 }: ChartCardProps) {
  return (
    <div className={cn("bg-bg-surface border border-border rounded-lg overflow-hidden", className)}>
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div>
          <h3 className="text-sm font-medium text-text-primary">{title}</h3>
          {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
        </div>
        {action && <div>{action}</div>}
      </div>
      <div className="p-4" style={{ height: loading ? height : undefined }}>
        {loading ? <Skeleton className="h-full w-full rounded" /> : children}
      </div>
    </div>
  );
}
