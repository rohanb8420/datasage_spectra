"use client";
import { cn } from "@/lib/utils";
import { AlertTriangle, AlertCircle, Info, CheckCircle, ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import type { AIAlert } from "@/types";

const severityConfig = {
  high: { icon: AlertTriangle, color: "text-red-400", bg: "bg-red-500/8 border-red-500/20" },
  medium: { icon: AlertCircle, color: "text-yellow-400", bg: "bg-yellow-500/8 border-yellow-500/20" },
  low: { icon: Info, color: "text-blue-400", bg: "bg-blue-500/8 border-blue-500/20" },
  success: { icon: CheckCircle, color: "text-emerald-400", bg: "bg-emerald-500/8 border-emerald-500/20" },
};

export function AlertCard({ alert, index }: { alert: AIAlert; index: number }) {
  const cfg = severityConfig[alert.severity as keyof typeof severityConfig] || severityConfig.low;
  const Icon = cfg.icon;

  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.06 }}
      className={cn("group flex gap-3 p-3 rounded-lg border", cfg.bg)}
    >
      <Icon className={cn("h-4 w-4 shrink-0 mt-0.5", cfg.color)} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-text-primary leading-snug">{alert.title}</p>
        <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{alert.description}</p>
        {alert.action && (
          <button className="mt-2 flex items-center gap-1 text-xs text-accent hover:underline">
            {alert.action}
            <ChevronRight className="h-3 w-3" />
          </button>
        )}
      </div>
    </motion.div>
  );
}
