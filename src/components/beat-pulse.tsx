"use client";

import type { PlaybackPhase } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Plain English subdivision names */
const SUBS = ["1", "e", "and", "a"] as const;

type Props = {
  phase: PlaybackPhase | null;
  playing: boolean;
  bpm: number | null;
  hasSync: boolean;
  barLabel?: string;
};

function subdivEnglish(subdiv: string | undefined): string {
  if (!subdiv || subdiv === "&") return "and";
  return subdiv;
}

export function BeatPulse({ phase, playing, bpm, hasSync, barLabel }: Props) {
  return (
    <div className="rounded-xl border border-[var(--ink-line)] bg-[var(--sheet)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)]">
            Live beat
          </p>
          <p className="mt-0.5 text-sm text-[var(--ink-muted)]">
            {playing
              ? hasSync
                ? "Following the song — yellow = now"
                : bpm
                  ? `Counting at ${bpm} BPM — yellow = now`
                  : "Play the track to follow the pulse"
              : "Press Play — beats flash so you can see the pocket"}
          </p>
        </div>
        <p className="text-sm font-semibold text-[var(--ink)]">
          {barLabel || "-"}
          {phase
            ? ` | Beat ${phase.beat} | ${subdivEnglish(phase.subdiv)}`
            : ""}
        </p>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-2">
        {[1, 2, 3, 4].map((beat) => {
          const active = playing && phase?.beat === beat;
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
                  "text-center text-lg font-bold",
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
                        "slot-chip",
                        slotOn ? "slot-now" : "filled",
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
    </div>
  );
}
