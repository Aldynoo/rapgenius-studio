"use client";

import { useState } from "react";
import type { BarRow } from "@/lib/types";
import { cn } from "@/lib/utils";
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

  const visible = showAll || bars.length <= PREVIEW ? bars : bars.slice(0, PREVIEW);

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-[var(--ink-line)] bg-[var(--sheet)] shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]">
        <table className="w-full min-w-[720px] border-collapse text-left font-mono text-sm">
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
                    )}
                  >
                    <div className="flex flex-col gap-1">
                      <span
                        className={cn(
                          "inline-flex w-fit rounded px-1.5 py-0.5 text-[11px] font-semibold tracking-tight",
                          beat.isBreath
                            ? "bg-[var(--breath-deep)]/20 text-[var(--breath-ink)]"
                            : "bg-[var(--ink)]/8 text-[var(--ink)]",
                        )}
                      >
                        {beat.label}
                      </span>
                      {beat.isBreath ? (
                        <span className="text-xs font-medium text-[var(--breath-ink)]">
                          {beat.breathLabel || "breath"}
                        </span>
                      ) : (
                        <span className="text-[13px] leading-snug text-[var(--ink)]">
                          {beat.words.join(" ")}
                        </span>
                      )}
                    </div>
                  </td>
                ))}
                <td className="px-3 py-2 align-top font-semibold tabular-nums text-[var(--ink)]">
                  {bar.totalSyllables}
                </td>
                <td className="px-3 py-2 align-top">
                  <span className="inline-flex size-7 items-center justify-center rounded-md bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent-ink)]">
                    {bar.rhymeLetter}
                  </span>
                </td>
                <td className="px-3 py-2 align-top text-xs tabular-nums text-[var(--ink-muted)]">
                  {bar.flowPattern}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t border-[var(--ink-line)] bg-[var(--sheet-head)]/60 px-3 py-2 text-xs text-[var(--ink-muted)]">
          Green cells = breath room. Labels show how syllables sit inside each
          beat: <strong>1</strong> · <strong>1 &</strong> ·{" "}
          <strong>1 & a</strong> · <strong>1 e & a</strong>
        </div>
      </div>
      {bars.length > PREVIEW && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowAll((v) => !v)}
        >
          {showAll
            ? "Show first 16 bars"
            : `Show all ${bars.length} bars`}
        </Button>
      )}
    </div>
  );
}
