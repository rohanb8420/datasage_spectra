"use client";
import { cn, formatBDT, formatPct } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";

interface KPICardProps {
  title: string;
  value: string;
  subtitle?: string;
  trend?: number;
  trendLabel?: string;
  status?: "success" | "warning" | "error" | "neutral";
  icon?: React.ReactNode;
  loading?: boolean;
  className?: string;
}

export function KPICard({ title, value, subtitle, trend, trendLabel, status = "neutral", icon, loading, className }: KPICardProps) {
  if (loading) return <Skeleton className={cn("h-24 rounded-lg", className)} />;

  const trendColor = trend === undefined ? "" : trend > 0 ? "text-emerald-400" : trend < 0 ? "text-red-400" : "text-muted-foreground";
  const TrendIcon = trend === undefined ? null : trend > 0 ? TrendingUp : trend < 0 ? TrendingDown : Minus;

  const statusBg = {
    success: "border-l-emerald-500/50",
    warning: "border-l-yellow-500/50",
    error: "border-l-red-500/50",
    neutral: "border-l-border",
  }[status];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "relative p-3.5 rounded-lg bg-bg-surface border border-border border-l-2 hover:bg-bg-elevated transition-colors cursor-default group",
        statusBg,
        className
      )}
    >
      <div className="flex items-start justify-between mb-2">
        <p className="text-xs text-muted-foreground font-medium leading-tight">{title}</p>
        {icon && <div className="text-muted-foreground group-hover:text-accent transition-colors">{icon}</div>}
      </div>
      <p className="text-2xl font-semibold text-text-primary tracking-tight leading-none mb-1.5">{value}</p>
      <div className="flex items-center gap-2">
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
        {trend !== undefined && TrendIcon && (
          <div className={cn("flex items-center gap-0.5 text-xs font-medium", trendColor)}>
            <TrendIcon className="h-3 w-3" />
            <span>{Math.abs(trend).toFixed(1)}%{trendLabel ? ` ${trendLabel}` : ""}</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}
