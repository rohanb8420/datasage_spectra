"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import {
  LayoutDashboard, ShoppingCart, TrendingUp, Users, Building2,
  Package, BarChart3, BrainCircuit, FileText, Settings,
  ChevronLeft, ChevronRight, Zap,
} from "lucide-react";
import { Tooltip, TooltipProvider } from "@/components/ui/tooltip";

const NAV_ITEMS = [
  { href: "/command-centre", icon: LayoutDashboard, label: "Command Centre", shortcut: "G C" },
  { href: "/procurement", icon: ShoppingCart, label: "Procurement", shortcut: "G P" },
  { href: "/sales", icon: TrendingUp, label: "Sales", shortcut: "G S" },
  { href: "/customers", icon: Users, label: "Customers", shortcut: "G U" },
  { href: "/vendors", icon: Building2, label: "Vendors", shortcut: "G V" },
  { href: "/products", icon: Package, label: "Products & Costing", shortcut: "G O" },
  { href: "/forecasting", icon: BarChart3, label: "Forecasting", shortcut: "G F" },
  { href: "/ai-analyst", icon: BrainCircuit, label: "AI Analyst", shortcut: "G A" },
  { href: "/reports", icon: FileText, label: "Reports", shortcut: "G R" },
  { href: "/admin", icon: Settings, label: "Administration", shortcut: "G I" },
];

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <TooltipProvider>
      <motion.aside
        animate={{ width: collapsed ? 52 : 216 }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        className="fixed left-0 top-0 h-screen z-30 flex flex-col bg-bg-surface border-r border-border overflow-hidden"
      >
        {/* Logo */}
        <div className={cn("flex items-center h-12 border-b border-border shrink-0 px-3", collapsed ? "justify-center" : "gap-2.5")}>
          <div className="w-6 h-6 rounded-md bg-accent flex items-center justify-center shrink-0">
            <Zap className="h-3.5 w-3.5 text-white" />
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.15 }}
                className="overflow-hidden whitespace-nowrap"
              >
                <span className="text-sm font-semibold text-text-primary tracking-tight">Datasage</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto scrollbar-thin py-2 px-1.5">
          {NAV_ITEMS.map(({ href, icon: Icon, label, shortcut }) => {
            const active = pathname.startsWith(href);
            const item = (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-2 py-1.5 transition-colors text-sm group",
                  active
                    ? "bg-accent/15 text-accent"
                    : "text-text-secondary hover:bg-bg-elevated hover:text-text-primary",
                  collapsed && "justify-center px-2"
                )}
              >
                <Icon className={cn("shrink-0", collapsed ? "h-4.5 w-4.5" : "h-4 w-4")} />
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: "auto" }}
                      exit={{ opacity: 0, width: 0 }}
                      transition={{ duration: 0.12 }}
                      className="whitespace-nowrap overflow-hidden font-medium"
                    >
                      {label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </Link>
            );

            if (collapsed) {
              return (
                <Tooltip key={href} content={label} side="right">
                  {item}
                </Tooltip>
              );
            }
            return item;
          })}
        </nav>

        {/* Collapse toggle */}
        <div className="border-t border-border p-2 shrink-0">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className={cn(
              "w-full flex items-center rounded-md p-1.5 text-muted-foreground hover:text-text-primary hover:bg-bg-elevated transition-colors",
              collapsed ? "justify-center" : "justify-between px-2"
            )}
          >
            {!collapsed && <span className="text-xs">Collapse</span>}
            {collapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </motion.aside>
    </TooltipProvider>
  );
}
