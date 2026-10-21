"use client";

import { useState } from "react";
import type { BarRow } from "@/lib/types";
import { cn } from "@/lib/utils";
import { rhymeSoftStyle, rhymeStyle } from "@/lib/rhyme-colors";
import { Button } from "@/components/ui/button";

type Props = {
  bars: BarRow[];
};

const PREVIEW = 16;

export function BarTable({ bars }: Props) {
  const [showAll, setShowAll] = useState(false);

  if (bars.length === 0) {
    return (
      <p className="text-sm text-[var(--ink-muted)]">
        No bars yet — analyze a track to fill the grid.
      </p>
    );
  }

  const visible =
    showAll || bars.length <= PREVIEW ? bars : bars.slice(0, PREVIEW);

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-[var(--ink-line)] bg-[var(--sheet)]">
        <table className="w-full min-w-[860px] border-collapse text-left font-mono text-sm">
          <thead>
            <tr className="bg-[var(--sheet-head)] text-[var(--ink)]">
              <th className="sticky left-0 z-10 bg-[var(--sheet-head)] px-3 py-2.5 text-xs font-semibold tracking-wide">
                #
              </th>
              <th className="px-3 py-2.5 text-xs font-semibold tracking-wide">
                Beat 1
              </th>
              <th className="px-3 py-2.5 text-xs font-semibold tracking-wide">
                Beat 2
              </th>
              <th className="px-3 py-2.5 text-xs font-semibold tracking-wide">
                Beat 3
              </th>
              <th className="px-3 py-2.5 text-xs font-semibold tracking-wide">
                Beat 4
              </th>
              <th className="px-3 py-2.5 text-xs font-semibold tracking-wide">
                Syllables
              </th>
              <th className="px-3 py-2.5 text-xs font-semibold tracking-wide">
                Rhyme
              </th>
              <th className="px-3 py-2.5 text-xs font-semibold tracking-wide">
                Flow
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((bar) => (
              <tr
                key={bar.index}
                className="border-t border-[var(--ink-line)] transition-colors hover:bg-[var(--sheet-hover)]"
              >
                <td className="sticky left-0 z-10 bg-[var(--sheet)] px-3 py-2 align-top text-xs text-[var(--ink-muted)]">
                  {bar.index + 1}
                </td>
                {bar.beats.map((beat, i) => (
                  <td
                    key={i}
                    className={cn(
                      "px-2 py-2 align-top",
                      beat.isBreath && "breath-cell",
                      !beat.isBreath && beat.hasBreathRoom && "breath-partial",
                    )}
                  >
                    <div className="flex flex-col gap-1.5">
                      <span className="inline-flex w-fit rounded px-1.5 py-0.5 text-[11px] font-semibold tracking-tight bg-[var(--ink)]/8 text-[var(--ink)]">
                        {beat.label}
                      </span>
                      <div className="flex flex-wrap gap-0.5">
                        {beat.slots.map((slot) => (
                          <span
                            key={slot.name}
                            className={cn(
                              "slot-chip",
                              slot.filled ? "filled" : "open",
                            )}
                            title={
                              slot.filled
                                ? `Syllable on “${slot.name}”`
                                : `Open “${slot.name}” — breath / rest`
                            }
                          >
                            {slot.name}
                          </span>
                        ))}
                      </div>
                      {beat.isBreath ? (
                        <span className="text-xs font-medium text-[var(--breath-ink)]">
                          {beat.breathLabel || "full beat breath"}
                        </span>
                      ) : (
                        <>
                          <span className="text-[13px] leading-snug text-[var(--ink)]">
                            {beat.words.join(" ")}
                          </span>
                          {beat.hasBreathRoom && (
                            <span className="text-[11px] font-medium text-[var(--breath-ink)]">
                              {beat.breathLabel}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                ))}
                <td className="px-3 py-2 align-top font-semibold tabular-nums text-[var(--ink)]">
                  {bar.totalSyllables}
                </td>
                <td className="px-3 py-2 align-top">
                  <div className="flex flex-col items-start gap-1">
                    <span
                      className="inline-flex size-7 items-center justify-center rounded-md text-xs font-bold"
                      style={rhymeStyle(bar.rhymeLetter)}
                    >
                      {bar.rhymeLetter}
                    </span>
                    <span
                      className="rounded px-1.5 py-0.5 text-[11px] font-semibold"
                      style={rhymeSoftStyle(bar.rhymeLetter)}
                    >
                      {bar.endWord.replace(/[^\w']/g, "") || "—"}
                    </span>
                  </div>
                </td>
                <td className="px-3 py-2 align-top text-xs tabular-nums text-[var(--ink-muted)]">
                  {bar.flowPattern}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t border-[var(--ink-line)] bg-[var(--sheet-head)]/70 px-3 py-2 text-xs text-[var(--ink-muted)]">
          Sky-blue chips (<strong>e</strong>, <strong>&</strong>,{" "}
          <strong>a</strong>, or a whole beat) = breath room. Packed chips = sung
          sixteenths. Colored end-words share a rhyme.
        </div>
      </div>
      {bars.length > PREVIEW && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowAll((v) => !v)}
        >
          {showAll ? "Show first 16 bars" : `Show all ${bars.length} bars`}
        </Button>
      )}
    </div>
  );
}
