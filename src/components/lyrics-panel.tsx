"use client";

import { useEffect, useRef } from "react";
import type { BarRow, PlaybackPhase } from "@/lib/types";
import { cn } from "@/lib/utils";
import { cleanWord } from "@/lib/syllables";
import { rhymeSoftStyle } from "@/lib/rhyme-colors";

type Props = {
  bars: BarRow[];
  phase: PlaybackPhase | null;
  playing: boolean;
};

export function LyricsPanel({ bars, phase, playing }: Props) {
  const activeRef = useRef<HTMLLIElement | null>(null);

  useEffect(() => {
    if (playing && phase && activeRef.current) {
      activeRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [phase?.barIndex, playing, phase]);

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
        Same color = those words rhyme. <strong className="text-[var(--ink)]">Bold</strong>{" "}
        words hit the strong beat. Sky badges show breath. Yellow row = now.
      </p>
      <ol className="space-y-2">
        {bars.map((bar) => {
          const isActive = playing && phase?.barIndex === bar.index;
          const words = bar.line.split(/(\s+)/);
          return (
            <li
              key={bar.index}
              ref={isActive ? activeRef : undefined}
              className={cn(
                "rounded-lg border px-3 py-2.5 transition-colors duration-100",
                isActive
                  ? "beat-flash border-[var(--pulse-line)]"
                  : "border-transparent border-b-[var(--ink-line)]",
              )}
            >
              <div className="flex gap-3">
                <span className="w-6 shrink-0 pt-0.5 font-mono text-xs text-[var(--ink-muted)]">
                  {bar.index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] leading-relaxed text-[var(--ink)]">
                    {words.map((part, i) => {
                      if (/^\s+$/.test(part) || !part) {
                        return <span key={i}>{part}</span>;
                      }
                      const bare = cleanWord(part);
                      const letter = bar.rhymeWordLetters[bare];
                      const strong = bar.strongWords.includes(bare);
                      return (
                        <span
                          key={i}
                          className={cn(
                            "rounded px-0.5",
                            strong && "font-bold",
                          )}
                          style={letter ? rhymeSoftStyle(letter) : undefined}
                        >
                          {part}
                        </span>
                      );
                    })}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {bar.beats.map((beat, bi) => {
                      const beatActive = isActive && phase?.beat === bi + 1;
                      if (beat.isBreath) {
                        return (
                          <span
                            key={bi}
                            className={cn(
                              "breath-badge",
                              beatActive && "beat-flash",
                            )}
                          >
                            Beat {bi + 1}: BREATH
                          </span>
                        );
                      }
                      if (beat.hasBreathRoom) {
                        return (
                          <span
                            key={bi}
                            className={cn(
                              "breath-badge",
                              beatActive && "beat-flash",
                            )}
                          >
                            Beat {bi + 1}: {beat.breathLabel}
                          </span>
                        );
                      }
                      return null;
                    })}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
