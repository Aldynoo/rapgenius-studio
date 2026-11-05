"use client";

import { useStudio } from "@/lib/project-store";
import { cn } from "@/lib/utils";
import { MOBILE_PRIMARY, NAV_ITEMS } from "@/components/studio/nav-items";
import { MoreHorizontal } from "lucide-react";

export function MobileBottomNav({
  onOpenMore,
}: {
  onOpenMore: () => void;
}) {
  const section = useStudio((s) => s.section);
  const setSection = useStudio((s) => s.setSection);
  const primary = NAV_ITEMS.filter((n) => MOBILE_PRIMARY.includes(n.id));
  const inPrimary = MOBILE_PRIMARY.includes(section);

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 border-t border-[var(--line)] bg-[var(--bg-panel)]/95 backdrop-blur-md md:hidden"
      style={{ paddingBottom: "max(0.35rem, env(safe-area-inset-bottom))" }}
    >
      <div className="mx-auto grid max-w-lg grid-cols-6 gap-0 px-1 pt-1">
        {primary.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-lg px-1 py-1.5 text-[10px] font-medium",
                active ? "text-[var(--amber)]" : "text-[var(--ink-muted)]",
              )}
            >
              <span
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full",
                  active && "bg-[var(--amber-soft)]",
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              {item.short}
            </button>
          );
        })}
        <button
          type="button"
          onClick={onOpenMore}
          className={cn(
            "flex flex-col items-center gap-0.5 rounded-lg px-1 py-1.5 text-[10px] font-medium",
            !inPrimary ? "text-[var(--amber)]" : "text-[var(--ink-muted)]",
          )}
        >
          <span
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-full",
              !inPrimary && "bg-[var(--amber-soft)]",
            )}
          >
            <MoreHorizontal className="h-4 w-4" />
          </span>
          More
        </button>
      </div>
    </nav>
  );
}

export function MobileMoreSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const section = useStudio((s) => s.section);
  const setSection = useStudio((s) => s.setSection);
  if (!open) return null;
  const secondary = NAV_ITEMS.filter((n) => !MOBILE_PRIMARY.includes(n.id));

  return (
    <div className="fixed inset-0 z-[60] md:hidden">
      <button
        type="button"
        className="absolute inset-0 bg-black/55"
        aria-label="Close"
        onClick={onClose}
      />
      <div
        className="absolute inset-x-0 bottom-0 max-h-[70dvh] overflow-y-auto rounded-t-2xl border border-[var(--line)] bg-[var(--bg-panel)] p-3 shadow-2xl"
        style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--line)]" />
        <div className="panel-title mb-2 px-1 text-base">More</div>
        <div className="grid grid-cols-2 gap-2">
          {secondary.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  onClose();
                }}
                className={cn(
                  "flex min-h-14 items-center gap-2 rounded-xl border border-[var(--line)] px-3 py-3 text-left text-sm",
                  active
                    ? "border-[var(--amber)]/40 bg-[var(--amber-soft)] text-[var(--amber)]"
                    : "bg-[var(--bg-elevated)] text-[var(--ink)]",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
