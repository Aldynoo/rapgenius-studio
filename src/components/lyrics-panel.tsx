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
    if (playing && phase && phase.barIndex >= 0 && activeRef.current) {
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
        Yellow row = current line. Yellow words = the beat playing right now.
        Colored endings rhyme.
      </p>
      <ol className="space-y-2">
        {bars.map((bar) => {
          const isActive =
            playing && phase != null && phase.barIndex === bar.index;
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
                <span className="w-6 shrink-0 pt-0.5 text-xs text-[var(--ink-muted)]">
                  {bar.index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] leading-relaxed text-[var(--ink)]">
                    {bar.beats.map((beat, bi) => {
                      const beatOn = isActive && phase?.beat === bi + 1;
                      if (beat.isBreath) {
                        return (
                          <span
                            key={bi}
                            className={cn(
                              "mx-0.5 inline-block rounded px-1 text-xs font-semibold text-[var(--breath-ink)]",
                              beatOn ? "beat-flash" : "bg-[var(--breath-soft)]",
                            )}
                          >
                            [breath]
                          </span>
                        );
                      }
                      return (
                        <span
                          key={bi}
                          className={cn(
                            "rounded px-0.5",
                            beatOn && "beat-flash font-semibold",
                          )}
                        >
                          {bi > 0 ? " " : ""}
                          {beat.words.map((w, wi) => {
                            const bare = cleanWord(w);
                            const letter = bar.rhymeWordLetters[bare];
                            const strong = beat.strongWords.includes(bare);
                            return (
                              <span key={`${bi}-${wi}`}>
                                {wi > 0 ? " " : ""}
                                <span
                                  className={cn(strong && "font-bold")}
                                  style={
                                    letter ? rhymeSoftStyle(letter) : undefined
                                  }
                                >
                                  {w}
                                </span>
                              </span>
                            );
                          })}
                        </span>
                      );
                    })}
                  </p>
                  {isActive && phase && (
                    <p className="mt-1 text-xs font-semibold text-[var(--pulse-ink)]">
                      Now: Beat {phase.beat} —{" "}
                      {phase.subdiv === "&" ? "and" : phase.subdiv}
                    </p>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
