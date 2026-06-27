"use client";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-bg-base">
      <Sidebar />
      <div className="ml-[216px] flex flex-col min-h-screen transition-all duration-300">
        <Topbar />
        <main className="flex-1 mt-12 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
