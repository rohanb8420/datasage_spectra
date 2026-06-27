"use client";
import { Search, Bell, Sun, Moon, Command, ChevronDown, Building, Calendar } from "lucide-react";
import { useTheme } from "next-themes";
import { useState, useEffect } from "react";
import { cn, initials } from "@/lib/utils";
import * as Popover from "@radix-ui/react-popover";
import { Button } from "@/components/ui/button";
import { CommandPalette } from "@/components/layout/command-palette";

const BUSINESS_UNITS = ["All Units", "Medical Gas", "Industrial Gas", "Engineering", "ASU Projects"];
const LOCATIONS = ["All Locations", "Dhaka", "Chattogram", "Sylhet", "Khulna", "Rajshahi"];

const CURRENT_USER = { name: "Farhan Rahman", role: "CEO", initials: "FR" };

export function Topbar() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  useEffect(() => setMounted(true), []);
  const [bu, setBu] = useState("All Units");
  const [location, setLocation] = useState("All Locations");

  return (
    <>
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
      <header className="fixed top-0 right-0 left-[216px] h-12 z-20 flex items-center gap-3 px-4 bg-bg-surface/90 backdrop-blur-md border-b border-border">
        {/* Search */}
        <button
          onClick={() => setCmdOpen(true)}
          className="flex items-center gap-2 h-7 px-2.5 rounded-md border border-border bg-bg-elevated text-muted-foreground hover:text-text-primary hover:border-border transition-all text-xs flex-1 max-w-64"
        >
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="flex-1 text-left">Search or jump to...</span>
          <kbd className="hidden md:inline-flex items-center gap-1 border border-border rounded px-1 py-0.5 text-2xs font-mono text-text-tertiary">
            <Command className="h-2.5 w-2.5" /> K
          </kbd>
        </button>

        <div className="flex items-center gap-1.5 ml-auto">
          {/* Business Unit selector */}
          <Popover.Root>
            <Popover.Trigger asChild>
              <button className="flex items-center gap-1.5 h-7 px-2.5 rounded-md border border-border bg-bg-elevated text-xs text-text-secondary hover:text-text-primary hover:border-border transition-colors">
                <Building className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{bu}</span>
                <ChevronDown className="h-3 w-3" />
              </button>
            </Popover.Trigger>
            <Popover.Content className="z-50 w-44 rounded-md border border-border bg-bg-elevated shadow-elevated p-1 animate-fade-in">
              {BUSINESS_UNITS.map((u) => (
                <button key={u} onClick={() => setBu(u)}
                  className={cn("w-full text-left px-2.5 py-1.5 rounded text-xs hover:bg-bg-overlay transition-colors",
                    bu === u ? "text-accent" : "text-text-secondary"
                  )}>
                  {u}
                </button>
              ))}
            </Popover.Content>
          </Popover.Root>

          {/* Location selector */}
          <Popover.Root>
            <Popover.Trigger asChild>
              <button className="flex items-center gap-1.5 h-7 px-2.5 rounded-md border border-border bg-bg-elevated text-xs text-text-secondary hover:text-text-primary transition-colors">
                <Calendar className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{location}</span>
                <ChevronDown className="h-3 w-3" />
              </button>
            </Popover.Trigger>
            <Popover.Content className="z-50 w-40 rounded-md border border-border bg-bg-elevated shadow-elevated p-1 animate-fade-in">
              {LOCATIONS.map((l) => (
                <button key={l} onClick={() => setLocation(l)}
                  className={cn("w-full text-left px-2.5 py-1.5 rounded text-xs hover:bg-bg-overlay transition-colors",
                    location === l ? "text-accent" : "text-text-secondary"
                  )}>
                  {l}
                </button>
              ))}
            </Popover.Content>
          </Popover.Root>

          {/* Command palette button */}
          <Button size="icon" variant="ghost" onClick={() => setCmdOpen(true)} className="h-7 w-7">
            <Command className="h-3.5 w-3.5" />
          </Button>

          {/* Notifications */}
          <Button size="icon" variant="ghost" className="h-7 w-7 relative">
            <Bell className="h-3.5 w-3.5" />
            <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-red-500" />
          </Button>

          {/* Theme toggle */}
          <Button size="icon" variant="ghost" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="h-7 w-7">
            {mounted && (theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />)}
          </Button>

          {/* User avatar */}
          <Popover.Root>
            <Popover.Trigger asChild>
              <button className="flex items-center gap-2 h-7 pl-1 pr-2.5 rounded-md hover:bg-bg-elevated transition-colors">
                <div className="w-6 h-6 rounded-full bg-accent/20 text-accent text-2xs font-semibold flex items-center justify-center">
                  {CURRENT_USER.initials}
                </div>
                <span className="hidden sm:inline text-xs text-text-secondary font-medium">{CURRENT_USER.name}</span>
              </button>
            </Popover.Trigger>
            <Popover.Content className="z-50 w-52 rounded-md border border-border bg-bg-elevated shadow-elevated p-2 animate-fade-in">
              <div className="px-2 py-1.5">
                <p className="text-sm font-medium text-text-primary">{CURRENT_USER.name}</p>
                <p className="text-xs text-muted-foreground">{CURRENT_USER.role}</p>
              </div>
              <div className="border-t border-border mt-1.5 pt-1.5 space-y-0.5">
                {["Profile", "Settings", "Switch Role", "Sign out"].map((item) => (
                  <button key={item} className="w-full text-left px-2 py-1.5 rounded text-xs text-text-secondary hover:bg-bg-overlay hover:text-text-primary transition-colors">
                    {item}
                  </button>
                ))}
              </div>
            </Popover.Content>
          </Popover.Root>
        </div>
      </header>
    </>
  );
}
