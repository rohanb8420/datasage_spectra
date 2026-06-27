import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatBDT(value: number, compact = false): string {
  if (compact) {
    if (value >= 10_000_000) return `৳ ${(value / 10_000_000).toFixed(1)} Cr`;
    if (value >= 100_000) return `৳ ${(value / 100_000).toFixed(1)} L`;
    if (value >= 1_000) return `৳ ${(value / 1_000).toFixed(1)} K`;
    return `৳ ${value.toFixed(0)}`;
  }
  return `৳ ${value.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

export function formatPct(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function daysUntil(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null;
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function riskColor(risk: string): string {
  switch (risk?.toLowerCase()) {
    case "critical": return "text-red-400 bg-red-400/10";
    case "high": return "text-orange-400 bg-orange-400/10";
    case "medium": return "text-yellow-400 bg-yellow-400/10";
    case "low": return "text-green-400 bg-green-400/10";
    default: return "text-muted-foreground bg-muted";
  }
}

export function statusColor(status: string): string {
  const s = status?.toLowerCase().replace(/_/g, " ");
  if (["paid", "delivered", "closed", "won", "good"].some(k => s?.includes(k)))
    return "text-emerald-400 bg-emerald-400/10";
  if (["overdue", "critical", "late", "lost", "blocked", "hold"].some(k => s?.includes(k)))
    return "text-red-400 bg-red-400/10";
  if (["partial", "transit", "watch", "pending"].some(k => s?.includes(k)))
    return "text-yellow-400 bg-yellow-400/10";
  if (["issued", "sent", "active", "acknowledged"].some(k => s?.includes(k)))
    return "text-blue-400 bg-blue-400/10";
  return "text-muted-foreground bg-muted";
}

export function stageLabel(stage: string): string {
  return stage
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function initials(name: string): string {
  return name.split(" ").slice(0, 2).map(w => w[0]).join("").toUpperCase();
}
