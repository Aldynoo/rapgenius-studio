"use client";

import { Mic } from "lucide-react";
import { cn } from "@/lib/utils";

/** Orange square with a mic tilted 45°. */
export function BrandMark({
  className,
  iconClassName,
}: {
  className?: string;
  iconClassName?: string;
}) {
  return (
    <div
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-md bg-[var(--amber)] text-[var(--primary-foreground)]",
        className,
      )}
      aria-hidden
    >
      <Mic
        className={cn("h-4 w-4 origin-center rotate-45", iconClassName)}
        strokeWidth={2.25}
      />
    </div>
  );
}

export function BrandWordmark({
  className,
  compact,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn(className)}>
      <div
        className={cn(
          "panel-title leading-none tracking-tight",
          compact ? "text-sm" : "text-sm",
        )}
      >
        RapGenius
      </div>
      <div className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)]">
        Studio
      </div>
    </div>
  );
}
