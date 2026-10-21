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
    if (playing && phase && activeRef.current) {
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
        <table className="w-full min-w-[900px] border-collapse text-left text-sm">
          <thead>
            <tr className="bg-[var(--sheet-head)] text-[var(--ink)]">
              <th className="sticky left-0 z-10 bg-[var(--sheet-head)] px-3 py-2.5 font-mono text-xs font-semibold">
                #
              </th>
              <th className="px-3 py-2.5 font-mono text-xs font-semibold">
                Beat 1
              </th>
              <th className="px-3 py-2.5 font-mono text-xs font-semibold">
                Beat 2
              </th>
              <th className="px-3 py-2.5 font-mono text-xs font-semibold">
                Beat 3
              </th>
              <th className="px-3 py-2.5 font-mono text-xs font-semibold">
                Beat 4
              </th>
              <th className="px-3 py-2.5 font-mono text-xs font-semibold">
                Syllables
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((bar) => {
              const isActive = playing && phase?.barIndex === bar.index;
              return (
                <tr
                  key={bar.index}
                  ref={isActive ? activeRef : undefined}
                  className={cn(
                    "border-t border-[var(--ink-line)] transition-colors",
                    isActive && "ring-2 ring-inset ring-[var(--pulse-line)]",
                  )}
                >
                  <td className="sticky left-0 z-10 bg-[var(--sheet)] px-3 py-2 align-top font-mono text-xs text-[var(--ink-muted)]">
                    {bar.index + 1}
                  </td>
                  {bar.beats.map((beat, i) => {
                    const beatActive = isActive && phase?.beat === i + 1;
                    return (
                      <td
                        key={i}
                        className={cn(
                          "px-2 py-2 align-top transition-colors duration-75",
                          beat.isBreath && "breath-cell",
                          !beat.isBreath && beat.hasBreathRoom && "breath-partial",
                          beatActive && "beat-flash",
                        )}
                      >
                        <div className="flex flex-col gap-1.5">
                          <div className="flex flex-wrap gap-0.5">
                            {beat.slots.map((slot, sIdx) => {
                              const slotNow =
                                beatActive && phase?.slot === sIdx;
                              return (
                                <span
                                  key={slot.name}
                                  className={cn(
                                    "slot-chip",
                                    slotNow
                                      ? "slot-now"
                                      : slot.filled
                                        ? "filled"
                                        : "open",
                                  )}
                                >
                                  {slot.name}
                                </span>
                              );
                            })}
                          </div>
                          {beat.isBreath ? (
                            <span className="breath-badge">
                              {beat.breathLabel || "BREATH"}
                            </span>
                          ) : (
                            <>
                              <p className="text-[13px] leading-snug text-[var(--ink)]">
                                {beat.words.map((w, wi) => {
                                  const bare = cleanWord(w);
                                  const letter = bar.rhymeWordLetters[bare];
                                  const strong = beat.strongWords.includes(bare);
                                  return (
                                    <span key={`${w}-${wi}`}>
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
                                <span className="breath-badge">
                                  {beat.breathLabel}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    );
                  })}
                  <td className="px-3 py-2 align-top font-mono font-semibold tabular-nums text-[var(--ink)]">
                    {bar.totalSyllables}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="border-t border-[var(--ink-line)] bg-[var(--sheet-head)] px-3 py-2 text-xs text-[var(--ink-muted)]">
          <strong>Bold</strong> = strong downbeat word ·{" "}
          <span className="breath-badge inline">BREATH</span> = room to inhale ·
          yellow flash = where the song is right now · colored words rhyme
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
