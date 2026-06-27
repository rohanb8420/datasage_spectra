"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { Search, LayoutDashboard, ShoppingCart, TrendingUp, Users, Building2, Package, BarChart3, BrainCircuit, FileText, Settings, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

const PAGES = [
  { href: "/command-centre", label: "Command Centre", icon: LayoutDashboard, description: "Executive KPIs and alerts" },
  { href: "/procurement", label: "Procurement", icon: ShoppingCart, description: "Kanban board and analytics" },
  { href: "/procurement/analytics", label: "Procurement Analytics", icon: BarChart3, description: "Spend analysis" },
  { href: "/sales", label: "Sales Pipeline", icon: TrendingUp, description: "Opportunity board" },
  { href: "/sales/analytics", label: "Sales Analytics", icon: BarChart3, description: "Revenue and margin" },
  { href: "/customers", label: "Customers", icon: Users, description: "Customer directory" },
  { href: "/vendors", label: "Vendors", icon: Building2, description: "Vendor directory" },
  { href: "/products", label: "Products & Costing", icon: Package, description: "Product catalogue" },
  { href: "/products/cost-model", label: "Cost Model", icon: Package, description: "Interactive cost builder" },
  { href: "/forecasting", label: "Forecasting", icon: BarChart3, description: "Demand forecast" },
  { href: "/ai-analyst", label: "AI Analyst", icon: BrainCircuit, description: "Natural language analysis" },
  { href: "/reports", label: "Reports", icon: FileText, description: "Business reports" },
  { href: "/reports/erp-integration", label: "ERP Integration", icon: Settings, description: "Integration status" },
  { href: "/admin", label: "Administration", icon: Settings, description: "Users and roles" },
];

const PROMPTS = [
  "Which vendors increased prices the most this quarter?",
  "Which tenders have low margins?",
  "Which customers have overdue balances?",
  "Forecast oxygen demand for the next 3 months.",
  "Which purchase orders are likely to be late?",
];

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [highlighted, setHighlighted] = useState(0);

  const filtered = query.length > 0
    ? PAGES.filter(p =>
        p.label.toLowerCase().includes(query.toLowerCase()) ||
        p.description.toLowerCase().includes(query.toLowerCase())
      )
    : PAGES.slice(0, 6);

  const promptsFiltered = query.length > 0
    ? PROMPTS.filter(p => p.toLowerCase().includes(query.toLowerCase()))
    : PROMPTS.slice(0, 3);

  useEffect(() => {
    if (!open) { setQuery(""); setHighlighted(0); }
  }, [open]);

  useEffect(() => {
    const all = filtered.length + promptsFiltered.length;
    const handler = (e: KeyboardEvent) => {
      if (!open) return;
      if (e.key === "ArrowDown") { e.preventDefault(); setHighlighted(h => Math.min(h + 1, all - 1)); }
      if (e.key === "ArrowUp") { e.preventDefault(); setHighlighted(h => Math.max(h - 1, 0)); }
      if (e.key === "Enter") {
        e.preventDefault();
        if (highlighted < filtered.length) {
          router.push(filtered[highlighted].href);
          onClose();
        } else {
          router.push(`/ai-analyst?q=${encodeURIComponent(promptsFiltered[highlighted - filtered.length])}`);
          onClose();
        }
      }
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, highlighted, filtered, promptsFiltered, router, onClose]);

  // Global shortcut
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") { e.preventDefault(); /* handled by parent */ }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm animate-fade-in" />
        <Dialog.Content className="fixed left-1/2 top-[20%] z-50 -translate-x-1/2 w-full max-w-lg outline-none animate-slide-up">
          <div className="bg-bg-surface border border-border rounded-xl shadow-overlay overflow-hidden">
            <div className="flex items-center gap-2.5 px-3.5 py-3 border-b border-border">
              <Search className="h-4 w-4 text-muted-foreground shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={(e) => { setQuery(e.target.value); setHighlighted(0); }}
                placeholder="Go to page or ask AI Analyst..."
                className="flex-1 bg-transparent text-sm text-text-primary placeholder:text-muted-foreground outline-none"
              />
              <kbd className="text-2xs text-muted-foreground border border-border rounded px-1.5 py-0.5 font-mono">ESC</kbd>
            </div>

            <div className="max-h-80 overflow-y-auto scrollbar-thin py-1.5">
              {filtered.length > 0 && (
                <div>
                  <p className="px-3 py-1.5 text-2xs text-muted-foreground font-medium uppercase tracking-wider">Navigation</p>
                  {filtered.map((p, i) => (
                    <button
                      key={p.href}
                      onClick={() => { router.push(p.href); onClose(); }}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2 text-left transition-colors",
                        highlighted === i ? "bg-accent/10" : "hover:bg-bg-elevated"
                      )}
                    >
                      <div className="w-7 h-7 rounded-md bg-bg-elevated border border-border flex items-center justify-center shrink-0">
                        <p.icon className="h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-text-primary font-medium">{p.label}</p>
                        <p className="text-xs text-muted-foreground">{p.description}</p>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100" />
                    </button>
                  ))}
                </div>
              )}

              {promptsFiltered.length > 0 && (
                <div className="mt-1">
                  <p className="px-3 py-1.5 text-2xs text-muted-foreground font-medium uppercase tracking-wider">Ask AI Analyst</p>
                  {promptsFiltered.map((p, i) => (
                    <button
                      key={p}
                      onClick={() => { router.push(`/ai-analyst?q=${encodeURIComponent(p)}`); onClose(); }}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2 text-left transition-colors",
                        highlighted === filtered.length + i ? "bg-accent/10" : "hover:bg-bg-elevated"
                      )}
                    >
                      <div className="w-7 h-7 rounded-md bg-bg-elevated border border-border flex items-center justify-center shrink-0">
                        <BrainCircuit className="h-3.5 w-3.5 text-accent" />
                      </div>
                      <p className="text-sm text-text-primary">{p}</p>
                    </button>
                  ))}
                </div>
              )}

              {filtered.length === 0 && promptsFiltered.length === 0 && (
                <p className="py-8 text-center text-sm text-muted-foreground">No results for &ldquo;{query}&rdquo;</p>
              )}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
