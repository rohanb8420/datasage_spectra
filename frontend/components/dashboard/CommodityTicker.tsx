"use client";
import { useEffect, useState } from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface Commodity {
  name: string;
  symbol: string;
  price: number;
  change: number;
  unit: string;
  currency: string;
}

const BASE_COMMODITIES: Commodity[] = [
  { name: "Steel HRC", symbol: "STEEL", price: 548.50, change: 1.2, unit: "/t", currency: "$" },
  { name: "Aluminum", symbol: "ALU", price: 2482.00, change: -0.4, unit: "/t", currency: "$" },
  { name: "Gold", symbol: "XAU", price: 3318.40, change: 0.8, unit: "/oz", currency: "$" },
  { name: "Natural Gas", symbol: "NG", price: 2.87, change: -1.5, unit: "/MMBtu", currency: "$" },
  { name: "Brent Crude", symbol: "BRT", price: 78.35, change: 0.3, unit: "/bbl", currency: "$" },
  { name: "Copper", symbol: "CU", price: 9842.00, change: 2.1, unit: "/t", currency: "$" },
  { name: "Zinc", symbol: "ZN", price: 2975.50, change: -0.7, unit: "/t", currency: "$" },
  { name: "LPG", symbol: "LPG", price: 578.00, change: 0.5, unit: "/t", currency: "$" },
  { name: "Iron Ore", symbol: "IO", price: 104.80, change: -0.9, unit: "/t", currency: "$" },
  { name: "Nickel", symbol: "NI", price: 16180.00, change: 1.8, unit: "/t", currency: "$" },
  { name: "Silver", symbol: "XAG", price: 33.28, change: -0.3, unit: "/oz", currency: "$" },
  { name: "Palladium", symbol: "XPD", price: 1048.00, change: 0.6, unit: "/oz", currency: "$" },
];

function randomDrift(base: number): number {
  return base + (Math.random() - 0.5) * base * 0.004;
}

export function CommodityTicker() {
  const [commodities, setCommodities] = useState<Commodity[]>(
    BASE_COMMODITIES.map(c => ({ ...c, price: randomDrift(c.price) }))
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setCommodities(prev =>
        prev.map(c => ({
          ...c,
          price: randomDrift(c.price),
          change: Math.round((c.change + (Math.random() - 0.5) * 0.12) * 10) / 10,
        }))
      );
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const items = [...commodities, ...commodities];

  return (
    <div className="w-full bg-bg-surface border-b border-border overflow-hidden">
      <div className="flex items-center">
        <div className="shrink-0 px-3 py-1.5 bg-accent/10 border-r border-border">
          <span className="text-2xs font-bold text-accent uppercase tracking-widest">Markets</span>
        </div>
        <div className="overflow-hidden flex-1">
          <div className="flex whitespace-nowrap ticker-animate">
            {items.map((c, i) => (
              <TickerItem key={`${c.symbol}-${i}`} commodity={c} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function TickerItem({ commodity: c }: { commodity: Commodity }) {
  const up = c.change > 0.05;
  const down = c.change < -0.05;

  const formattedPrice =
    c.price < 10
      ? c.price.toFixed(2)
      : c.price < 1000
      ? c.price.toFixed(1)
      : c.price.toLocaleString("en", { maximumFractionDigits: 0 });

  return (
    <div className="inline-flex items-center gap-1.5 px-4 py-1.5 border-r border-border/50 shrink-0">
      <span className="text-2xs font-bold text-muted-foreground">{c.symbol}</span>
      <span className="text-xs font-medium text-text-primary">
        {c.currency}{formattedPrice}{c.unit}
      </span>
      <span className={`inline-flex items-center gap-0.5 text-2xs font-medium ${
        up ? "text-emerald-400" : down ? "text-red-400" : "text-muted-foreground"
      }`}>
        {up ? <TrendingUp className="h-2.5 w-2.5" /> : down ? <TrendingDown className="h-2.5 w-2.5" /> : <Minus className="h-2.5 w-2.5" />}
        {up ? "+" : ""}{c.change.toFixed(1)}%
      </span>
    </div>
  );
}
