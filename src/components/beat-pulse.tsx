"use client";

import type { PlaybackPhase } from "@/lib/types";
import { cn } from "@/lib/utils";
import { formatTime } from "@/lib/sync";

const SUBS = ["1", "e", "and", "a"] as const;

type Props = {
  phase: PlaybackPhase | null;
  playing: boolean;
  bpm: number | null;
  hasSync: boolean;
  barLabel?: string;
  lyricPreview?: string;
};

function subdivEnglish(subdiv: string | undefined): string {
  if (!subdiv || subdiv === "&") return "and";
  return subdiv;
}

export function BeatPulse({
  phase,
  playing,
  bpm,
  hasSync,
  barLabel,
  lyricPreview,
}: Props) {
  return (
    <div className="sticky top-2 z-20 rounded-xl border border-[var(--ink-line)] bg-[var(--sheet)] p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)]">
            Where you are
          </p>
          <p className="mt-0.5 text-sm text-[var(--ink-muted)]">
            {playing
              ? "Yellow = this beat and this slice (1 / e / and / a)"
              : "Press Play — we light the beat and the lyric line together"}
          </p>
        </div>
        <div className="text-right text-sm font-semibold text-[var(--ink)]">
          <p>
            {barLabel || "Waiting"}
            {phase
              ? ` | Beat ${phase.beat} | ${subdivEnglish(phase.subdiv)}`
              : ""}
          </p>
          <p className="text-xs font-normal text-[var(--ink-muted)]">
            {phase ? formatTime(phase.songTime) : "0:00"}
            {bpm ? ` · ${bpm} BPM` : ""}
            {hasSync ? " · lyric sync" : ""}
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-2">
        {[1, 2, 3, 4].map((beat) => {
          const active = Boolean(playing && phase && phase.beat === beat);
          return (
            <div
              key={beat}
              className={cn(
                "rounded-lg border px-2 py-3 transition-colors duration-75",
                active
                  ? "beat-flash border-[var(--pulse-line)]"
                  : "border-[var(--ink-line)] bg-[var(--sheet-head)]",
              )}
            >
              <p
                className={cn(
                  "text-center text-2xl font-bold",
                  active ? "text-[var(--pulse-ink)]" : "text-[var(--ink-muted)]",
                )}
              >
                {beat}
              </p>
              <div className="mt-2 flex justify-center gap-1">
                {SUBS.map((name, slot) => {
                  const slotOn = active && phase?.slot === slot;
                  return (
                    <span
                      key={name}
                      className={cn(
                        "slot-chip min-w-[1.6rem]",
                        slotOn ? "slot-now" : active ? "filled" : "filled",
                        slotOn && "scale-110",
                      )}
                    >
                      {name}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div
        className={cn(
          "mt-3 rounded-lg border px-3 py-2 text-sm transition-colors duration-100",
          playing && phase && phase.barIndex >= 0
            ? "beat-flash border-[var(--pulse-line)]"
            : "border-[var(--ink-line)] bg-[var(--sheet-head)]",
        )}
      >
        <p className="text-[10px] uppercase tracking-wide text-[var(--ink-muted)]">
          Current lyric
        </p>
        <p className="mt-0.5 font-medium text-[var(--ink)]">
          {lyricPreview ||
            (playing ? "Intro / instrumental…" : "Play to follow lyrics")}
        </p>
      </div>
    </div>
  );
}
