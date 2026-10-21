"use client";

import { useEffect, useRef, useState } from "react";
import type { BarRow, PlaybackPhase } from "@/lib/types";
import { cn } from "@/lib/utils";
import { cleanWord } from "@/lib/syllables";
import { rhymeSoftStyle } from "@/lib/rhyme-colors";
import { Button } from "@/components/ui/button";

type Props = {
  bars: BarRow[];
  phase: PlaybackPhase | null;
  playing: boolean;
};

const PREVIEW = 20;

export function BarTable({ bars, phase, playing }: Props) {
  const [showAll, setShowAll] = useState(false);
  const activeRef = useRef<HTMLTableRowElement | null>(null);

  useEffect(() => {
    if (playing && phase && phase.barIndex >= 0 && activeRef.current) {
      activeRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [phase?.barIndex, playing, phase]);

  if (bars.length === 0) {
    return (
      <p className="text-sm text-[var(--ink-muted)]">
        No bars yet — analyze a track to fill the grid.
      </p>
    );
  }

  const visible =
    showAll || bars.length <= PREVIEW || playing
      ? bars
      : bars.slice(0, PREVIEW);

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-[var(--ink-line)] bg-[var(--sheet)]">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead>
            <tr className="bg-[var(--sheet-head)] text-[var(--ink)]">
              <th className="sticky left-0 z-10 bg-[var(--sheet-head)] px-3 py-2.5 text-xs font-semibold">
                Bar
              </th>
              <th className="px-3 py-2.5 text-xs font-semibold">Beat 1</th>
              <th className="px-3 py-2.5 text-xs font-semibold">Beat 2</th>
              <th className="px-3 py-2.5 text-xs font-semibold">Beat 3</th>
              <th className="px-3 py-2.5 text-xs font-semibold">Beat 4</th>
              <th className="px-3 py-2.5 text-xs font-semibold">Syllables</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((bar) => {
              const isActive =
                playing && phase != null && phase.barIndex === bar.index;
              return (
                <tr
                  key={bar.index}
                  ref={isActive ? activeRef : undefined}
                  className={cn(
                    "border-t border-[var(--ink-line)]",
                    isActive && "bg-[var(--pulse)]/30",
                  )}
                >
                  <td className="sticky left-0 z-10 bg-[var(--sheet)] px-3 py-2.5 align-top text-xs text-[var(--ink-muted)]">
                    {bar.index + 1}
                  </td>
                  {bar.beats.map((beat, i) => {
                    const beatActive = isActive && phase?.beat === i + 1;
                    return (
                      <td
                        key={i}
                        className={cn(
                          "px-3 py-2.5 align-top transition-colors duration-75",
                          beat.isBreath && "breath-cell",
                          !beat.isBreath &&
                            beat.hasBreathRoom &&
                            "breath-partial",
                          beatActive && "beat-flash ring-2 ring-inset ring-[var(--pulse-line)]",
                        )}
                      >
                        <div className="mb-1 flex flex-wrap items-center gap-1">
                          <span
                            className={cn(
                              "rounded px-1.5 py-0.5 text-[11px] font-bold",
                              beatActive
                                ? "bg-[var(--pulse-ink)] text-[var(--pulse)]"
                                : "bg-[var(--ink)]/8 text-[var(--ink-muted)]",
                            )}
                          >
                            {beat.label}
                          </span>
                          {beatActive && phase && (
                            <span className="slot-chip slot-now">
                              {phase.subdiv === "&" ? "and" : phase.subdiv}
                            </span>
                          )}
                        </div>
                        {beat.isBreath ? (
                          <p className="text-sm font-semibold text-[var(--breath-ink)]">
                            {beat.breathLabel || "breath"}
                          </p>
                        ) : (
                          <>
                            <p
                              className={cn(
                                "text-[15px] leading-snug text-[var(--ink)]",
                                beatActive && "font-semibold",
                              )}
                            >
                              {beat.words.map((w, wi) => {
                                const bare = cleanWord(w);
                                const letter = bar.rhymeWordLetters[bare];
                                const strong =
                                  beat.strongWords.includes(bare);
                                return (
                                  <span key={`${bar.index}-${i}-${wi}`}>
                                    {wi > 0 ? " " : ""}
                                    <span
                                      className={cn(strong && "font-bold")}
                                      style={
                                        letter
                                          ? rhymeSoftStyle(letter)
                                          : undefined
                                      }
                                    >
                                      {w}
                                    </span>
                                  </span>
                                );
                              })}
                            </p>
                            {beat.hasBreathRoom && (
                              <p className="mt-1 text-xs font-medium text-[var(--breath-ink)]">
                                {beat.breathLabel}
                              </p>
                            )}
                          </>
                        )}
                      </td>
                    );
                  })}
                  <td className="px-3 py-2.5 align-top font-semibold tabular-nums text-[var(--ink)]">
                    {bar.totalSyllables}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="border-t border-[var(--ink-line)] bg-[var(--sheet-head)] px-3 py-2 text-xs text-[var(--ink-muted)]">
          Yellow cell = the beat playing now. The little chip (1 / e / and / a)
          is the exact slice. Bold words are strong hits.
        </div>
      </div>
      {!playing && bars.length > PREVIEW && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowAll((v) => !v)}
        >
          {showAll ? "Show fewer bars" : `Show all ${bars.length} bars`}
        </Button>
      )}
    </div>
  );
}
