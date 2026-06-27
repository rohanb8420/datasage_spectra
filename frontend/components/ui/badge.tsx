import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "default" | "success" | "warning" | "error" | "info" | "neutral";
  size?: "sm" | "md";
  className?: string;
}

const variants = {
  default: "bg-accent/15 text-accent border-accent/25",
  success: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  warning: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  error: "bg-red-500/10 text-red-400 border-red-500/20",
  info: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  neutral: "bg-muted text-muted-foreground border-border",
};

export function Badge({ children, variant = "default", size = "md", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center border font-medium rounded-md",
        size === "sm" ? "px-1.5 py-0 text-2xs" : "px-2 py-0.5 text-xs",
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function RiskBadge({ risk }: { risk?: string }) {
  const map: Record<string, BadgeProps["variant"]> = {
    low: "success", medium: "warning", high: "error", critical: "error",
  };
  return risk ? <Badge variant={map[risk] || "neutral"}>{risk?.toUpperCase()}</Badge> : null;
}

export function StatusBadge({ status }: { status?: string }) {
  const s = (status || "").toLowerCase().replace(/_/g, " ");
  let v: BadgeProps["variant"] = "neutral";
  if (["paid", "delivered", "closed", "won", "good", "completed"].some(k => s.includes(k))) v = "success";
  else if (["overdue", "critical", "late", "lost", "blocked", "hold"].some(k => s.includes(k))) v = "error";
  else if (["partial", "transit", "watch", "pending", "on hold"].some(k => s.includes(k))) v = "warning";
  else if (["issued", "sent", "active", "acknowledged", "approved"].some(k => s.includes(k))) v = "info";
  return <Badge variant={v}>{(status || "").replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())}</Badge>;
}
