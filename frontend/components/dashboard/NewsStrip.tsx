"use client";
import { ExternalLink, Clock } from "lucide-react";

interface NewsItem {
  headline: string;
  source: string;
  age: string;
  tag: string;
  tagColor: string;
}

const NEWS: NewsItem[] = [
  {
    headline: "Bangladesh Medical Gas Market to Reach $2.1B by 2027 Amid Hospital Infrastructure Push",
    source: "Daily Star Business",
    age: "1h ago",
    tag: "Market",
    tagColor: "bg-accent/15 text-accent",
  },
  {
    headline: "Government Approves ৳50B Healthcare Infrastructure Investment — Gas Supply Tenders Expected",
    source: "Financial Express BD",
    age: "3h ago",
    tag: "Policy",
    tagColor: "bg-emerald-500/15 text-emerald-400",
  },
  {
    headline: "Global Liquid Oxygen Prices Surge 8% on Supply Chain Tightening in South Asia",
    source: "ICIS Chemicals",
    age: "5h ago",
    tag: "Commodities",
    tagColor: "bg-orange-500/15 text-orange-400",
  },
  {
    headline: "Dhaka Medical College Hospital Floats ৳12Cr Medical Gas Supply RFQ",
    source: "Procurement Gazette BD",
    age: "7h ago",
    tag: "Tender",
    tagColor: "bg-purple-500/15 text-purple-400",
  },
  {
    headline: "Industrial Gas Consumption in Bangladesh Up 18% YoY Driven by Textile Sector Recovery",
    source: "The Business Standard",
    age: "9h ago",
    tag: "Industry",
    tagColor: "bg-cyan-500/15 text-cyan-400",
  },
  {
    headline: "India Raises Export Duty on Compressed Gas Cylinders — Bangladeshi Importers Brace for Impact",
    source: "Reuters South Asia",
    age: "12h ago",
    tag: "Trade",
    tagColor: "bg-yellow-500/15 text-yellow-400",
  },
];

export function NewsStrip() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
      {NEWS.map((item, i) => (
        <div
          key={i}
          className="bg-bg-surface border border-border rounded-lg p-3 hover:border-accent/40 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2">
            <span className={`text-2xs font-semibold px-1.5 py-0.5 rounded ${item.tagColor}`}>{item.tag}</span>
            <div className="flex items-center gap-1 text-2xs text-muted-foreground">
              <Clock className="h-2.5 w-2.5" />
              {item.age}
            </div>
          </div>
          <p className="text-xs font-medium text-text-primary leading-snug line-clamp-2 group-hover:text-accent transition-colors">
            {item.headline}
          </p>
          <p className="text-2xs text-muted-foreground mt-1.5 flex items-center gap-1">
            {item.source}
            <ExternalLink className="h-2.5 w-2.5 opacity-0 group-hover:opacity-60 transition-opacity" />
          </p>
        </div>
      ))}
    </div>
  );
}
