"use client";

import { useMemo, useState } from "react";
import { ProGate } from "@/components/studio/upgrade-modal";
import {
  analyzeAdvancedFlow,
  buildFlowHeatmap,
} from "@/lib/coach/flow-heatmap";
import { cn } from "@/lib/utils";

const LABEL_COLOR: Record<string, string> = {
  empty: "bg-[var(--bg-elevated)] text-[var(--ink-muted)]",
  ok: "bg-[var(--green)]/20 text-[var(--green)]",
  crowded: "bg-[var(--yellow)]/25 text-[#e6c35c]",
  peak: "bg-[var(--red-soft)] text-[#ff9a9a]",
};

export function FlowHeatmapPanel({
  bars,
  styleId,
  bpm,
}: {
  bars: string[];
  styleId: string;
  bpm: number;
}) {
  const [barIndex, setBarIndex] = useState(0);
  const line = bars[barIndex] || "";
  const heat = useMemo(
    () => buildFlowHeatmap(line, styleId, bpm),
    [line, styleId, bpm],
  );
  const advanced = useMemo(
    () => analyzeAdvancedFlow(bars, styleId, bpm),
    [bars, styleId, bpm],
  );

  return (
    <ProGate
      feature="advancedFlow"
      fallback={
        <div className="panel p-4 text-sm text-[var(--ink-muted)]">
          <div className="panel-title text-base text-[var(--ink)]">
            Flow heatmap · Pro
          </div>
          <p className="mt-1">
            Per-beat density, kick/clap balance, and internal rhyme stats —
            musical observations, not talent scores.
          </p>
        </div>
      }
    >
      <div className="panel space-y-3 p-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="panel-title text-base">Flow heatmap</div>
            <p className="text-xs text-[var(--ink-muted)]">
              Observations from syllable placement — not a talent score.
            </p>
          </div>
          {bars.length > 0 && (
            <label className="text-xs text-[var(--ink-muted)]">
              Bar{" "}
              <select
                className="ml-1 rounded border border-[var(--line)] bg-[var(--bg-deep)] px-2 py-1 text-[var(--ink)]"
                value={barIndex}
                onChange={(e) => setBarIndex(Number(e.target.value))}
              >
                {bars.map((_, i) => (
                  <option key={i} value={i}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        {bars.length === 0 ? (
          <p className="text-sm text-[var(--ink-muted)]">
            Write bars to see the heatmap.
          </p>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {heat.map((c) => (
              <div
                key={c.beat}
                className={cn(
                  "rounded-lg px-2 py-3 text-center text-xs",
                  LABEL_COLOR[c.label],
                )}
              >
                <div className="font-mono text-[10px] opacity-80">
                  {c.beat} {c.beat % 2 ? "kick" : "clap"}
                </div>
                <div className="mt-1 text-lg font-semibold">{c.syllables}</div>
                <div className="uppercase tracking-wide">{c.label}</div>
              </div>
            ))}
          </div>
        )}
        <div className="grid gap-2 text-xs text-[var(--ink-muted)] sm:grid-cols-3">
          <div className="rounded-md bg-[var(--bg-elevated)] p-2">
            Density variance{" "}
            <span className="text-[var(--ink)]">
              {advanced.densityVariance.toFixed(2)}
            </span>
          </div>
          <div className="rounded-md bg-[var(--bg-elevated)] p-2">
            Internal rhymes{" "}
            <span className="text-[var(--ink)]">
              {advanced.internalRhymeHits}
            </span>
          </div>
          <div className="rounded-md bg-[var(--bg-elevated)] p-2">
            Kick share{" "}
            <span className="text-[var(--ink)]">
              {(advanced.kickClapBalance * 100).toFixed(0)}%
            </span>
          </div>
        </div>
      </div>
    </ProGate>
  );
}
