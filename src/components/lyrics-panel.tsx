"use client";

import type { BarRow } from "@/lib/types";
import { cn } from "@/lib/utils";
import { rhymeSoftStyle, rhymeStyle } from "@/lib/rhyme-colors";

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
    <div className="space-y-4">
      <p className="text-sm text-[var(--ink-muted)]">
        End-words are colored by rhyme family. Sky-blue markers show where you
        can breathe — a free <code>&</code>, <code>e</code>, <code>a</code>, or a
        full beat.
      </p>
      <ol className="space-y-3 font-[family-name:var(--font-body)] text-[15px] leading-relaxed">
        {bars.map((bar) => {
          const words = bar.line.split(/\s+/).filter(Boolean);
          const last = words[words.length - 1] || "";
          const head = words.slice(0, -1).join(" ");
          const openParts = bar.beats.flatMap((b) =>
            b.openSlots.map((s) => ({ beat: b, slot: s })),
          );

          return (
            <li
              key={bar.index}
              className="grid grid-cols-[2rem_1fr_auto] items-start gap-2 border-b border-[var(--ink-line)]/70 pb-3 last:border-0"
            >
              <span className="pt-1 font-mono text-xs text-[var(--ink-muted)]">
                {bar.index + 1}
              </span>
              <div>
                <p className="text-[var(--ink)]">
                  {head ? <span>{head} </span> : null}
                  <span
                    className="rounded px-1.5 py-0.5 font-semibold"
                    style={rhymeSoftStyle(bar.rhymeLetter)}
                  >
                    {last}
                  </span>
                </p>
                {openParts.length > 0 && (
                  <p className="mt-1.5 flex flex-wrap gap-1">
                    {bar.beats.map((beat, i) =>
                      beat.openSlots.length ? (
                        <span
                          key={i}
                          className="breath-inline rounded px-1.5 py-0.5 text-[11px] font-medium"
                        >
                          Beat {i + 1}: open {beat.openSlots.join(" · ")}
                          {beat.isBreath ? " (full)" : ""}
                        </span>
                      ) : null,
                    )}
                  </p>
                )}
              </div>
              <span
                className={cn(
                  "mt-0.5 inline-flex size-7 items-center justify-center rounded-md text-xs font-bold",
                )}
                style={rhymeStyle(bar.rhymeLetter)}
              >
                {bar.rhymeLetter}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
