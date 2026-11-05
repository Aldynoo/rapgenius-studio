"use client";

import { useStudio } from "@/lib/project-store";
import { Gauge } from "lucide-react";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "@/components/studio/nav-items";

export function StudioSidebar({
  onNavigate,
}: {
  onNavigate?: () => void;
}) {
  const section = useStudio((s) => s.section);
  const setSection = useStudio((s) => s.setSection);

  return (
    <aside className="flex h-full w-[min(100vw,16.5rem)] shrink-0 flex-col border-r border-[var(--line)] bg-[var(--sidebar)] md:w-[220px]">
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
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSection(item.id);
                onNavigate?.();
              }}
              className={cn(
                "flex min-h-11 w-full items-center gap-2.5 rounded-md px-2.5 py-2.5 text-left text-[13px] font-medium transition-colors md:min-h-0 md:py-2",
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
      <div className="hidden border-t border-[var(--line)] p-3 text-[10px] leading-snug text-[var(--ink-muted)] md:block">
        Beat-locked Web Audio guides. Coaching never invents milliseconds.
      </div>
    </aside>
  );
}
