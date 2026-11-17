"use client";

import { useStudio } from "@/lib/project-store";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "@/components/studio/nav-items";
import { BrandMark, BrandWordmark } from "@/components/studio/brand-mark";

export function StudioSidebar({
  onNavigate,
}: {
  onNavigate?: () => void;
}) {
  const section = useStudio((s) => s.section);
  const setSection = useStudio((s) => s.setSection);

  return (
    <aside className="flex h-full w-[min(100vw,16.5rem)] shrink-0 flex-col border-r border-[var(--line)] bg-[var(--sidebar)] md:w-[220px]">
      <div className="border-b border-[var(--line)] px-3 py-3">
        <button
          type="button"
          onClick={() => {
            setSection("dashboard");
            onNavigate?.();
          }}
          className={cn(
            "flex w-full items-center gap-2 rounded-lg px-1 py-1 text-left transition-colors hover:bg-[var(--bg-hover)]",
            section === "dashboard" && "bg-[var(--amber-soft)]",
          )}
          aria-label="RapGenius Studio home"
          title="Home"
        >
          <BrandMark />
          <BrandWordmark />
        </button>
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
