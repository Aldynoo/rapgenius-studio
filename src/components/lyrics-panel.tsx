"use client";

import type { BarRow } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  bars: BarRow[];
};

export function LyricsPanel({ bars }: Props) {
  if (bars.length === 0) {
    return (
      <p className="text-sm text-[var(--ink-muted)]">
        Lyrics will appear here after analysis.
      </p>
    );
  }

  return (
    <ol className="space-y-2 font-[family-name:var(--font-body)] text-[15px] leading-relaxed">
      {bars.map((bar) => (
        <li
          key={bar.index}
          className="grid grid-cols-[2rem_1fr_auto] items-start gap-2"
        >
          <span className="pt-0.5 font-mono text-xs text-[var(--ink-muted)]">
            {bar.index + 1}
          </span>
          <p className="text-[var(--ink)]">
            {bar.beats.map((beat, i) =>
              beat.isBreath ? (
                <span
                  key={i}
                  className="breath-inline mx-0.5 inline rounded px-1 text-xs font-medium"
                  title={beat.breathLabel}
                >
                  ⌊{beat.breathLabel?.replace(" breath", "") || "rest"}⌋
                </span>
              ) : (
                <span key={i} className={cn(i > 0 && "ml-1")}>
                  {beat.words.join(" ")}
                </span>
              ),
            )}
          </p>
          <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[var(--accent-ink)]">
            {bar.rhymeLetter}
          </span>
        </li>
      ))}
    </ol>
  );
}
