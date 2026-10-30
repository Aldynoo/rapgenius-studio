"use client";

import type { StudioSection } from "@/lib/project-store";
import { useStudio } from "@/lib/project-store";
import {
  Activity,
  Disc3,
  FlaskConical,
  Gauge,
  History,
  LayoutDashboard,
  Mic2,
  Settings,
  Sparkles,
  FolderOpen,
  Wind,
  Dumbbell,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV: {
  id: StudioSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "projects", label: "My Projects", icon: FolderOpen },
  { id: "beat", label: "Beat Analyzer", icon: Disc3 },
  { id: "lyrics", label: "Lyric Studio", icon: Sparkles },
  { id: "flow", label: "Flow Coach", icon: Activity },
  { id: "breath", label: "Breath Coach", icon: Wind },
  { id: "record", label: "Recording Studio", icon: Mic2 },
  { id: "legendary", label: "Legendary Flow Lab", icon: FlaskConical },
  { id: "practice", label: "Practice Center", icon: Dumbbell },
  { id: "history", label: "Performance History", icon: History },
  { id: "settings", label: "Settings", icon: Settings },
];

export function StudioSidebar() {
  const section = useStudio((s) => s.section);
  const setSection = useStudio((s) => s.setSection);

  return (
    <aside className="flex h-full w-[220px] shrink-0 flex-col border-r border-[var(--line)] bg-[var(--sidebar)]">
      <div className="border-b border-[var(--line)] px-4 py-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--amber)] text-[var(--primary-foreground)]">
            <Gauge className="h-4 w-4" />
          </div>
          <div>
            <div className="panel-title text-sm leading-none tracking-tight">
              RapGenius
            </div>
            <div className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              AI Studio
            </div>
          </div>
        </div>
      </div>
      <nav className="studio-scroll flex-1 space-y-0.5 overflow-y-auto p-2">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] font-medium transition-colors",
                active
                  ? "bg-[var(--amber-soft)] text-[var(--amber)]"
                  : "text-[var(--ink-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink)]",
              )}
            >
              <Icon className="h-4 w-4 shrink-0 opacity-90" />
              {item.label}
            </button>
          );
        })}
      </nav>
      <div className="border-t border-[var(--line)] p-3 text-[10px] leading-snug text-[var(--ink-muted)]">
        Deterministic audio + lyric analysis. LLM coaching interprets measurements — never invents milliseconds.
      </div>
    </aside>
  );
}
