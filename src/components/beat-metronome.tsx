"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Pause, Play, RotateCcw, Square } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  bpm?: number;
};

export function BeatMetronome({ bpm = 86 }: Props) {
  const [playing, setPlaying] = useState(false);
  const [beat, setBeat] = useState(0);
  const [bar, setBar] = useState(1);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const beatRef = useRef(0);

  const clearTimer = useCallback(() => {
    if (timerRef.current != null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const click = useCallback((isDownbeat: boolean) => {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtxRef.current) audioCtxRef.current = new Ctx();
    const ctx = audioCtxRef.current;
    if (ctx.state === "suspended") void ctx.resume();

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = isDownbeat ? 880 : 660;
    gain.gain.value = 0.0001;
    gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.001);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  }, []);

  const advance = useCallback(() => {
    const prev = beatRef.current;
    const next = prev >= 4 ? 1 : prev + 1;
    if (prev === 4) setBar((b) => b + 1);
    if (prev === 0) setBar(1);
    beatRef.current = next;
    setBeat(next);
    click(next === 1);
  }, [click]);

  const stop = useCallback(() => {
    clearTimer();
    setPlaying(false);
    beatRef.current = 0;
    setBeat(0);
    setBar(1);
  }, [clearTimer]);

  const startLoop = useCallback(() => {
    clearTimer();
    setPlaying(true);
    advance();
    timerRef.current = window.setInterval(advance, 60_000 / bpm);
  }, [advance, bpm, clearTimer]);

  const play = useCallback(() => startLoop(), [startLoop]);

  const pause = useCallback(() => {
    clearTimer();
    setPlaying(false);
  }, [clearTimer]);

  const restart = useCallback(() => {
    beatRef.current = 0;
    setBeat(0);
    setBar(1);
    startLoop();
  }, [startLoop]);

  useEffect(() => () => clearTimer(), [clearTimer]);

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-[var(--ink-line)] bg-[var(--sheet)] p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              Practice metronome
            </p>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Demo mode — count 1-2-3-4 at {bpm} BPM. Paste a YouTube link for a
              real track.
            </p>
          </div>
          <p className="font-mono text-sm text-[var(--ink)]">
            Bar {bar} · Beat {beat || "—"}
          </p>
        </div>
        <div className="mt-5 grid grid-cols-4 gap-2 sm:gap-3">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className={cn(
                "flex aspect-[4/3] items-center justify-center rounded-lg border text-2xl font-bold transition-all duration-100",
                beat === n
                  ? n === 1
                    ? "scale-[1.03] border-[var(--breath-deep)] bg-[var(--breath)] text-[var(--breath-ink)] shadow-[0_0_0_3px_rgba(61,204,122,0.35)]"
                    : "scale-[1.03] border-[var(--accent-ink)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                  : "border-[var(--ink-line)] bg-white/50 text-[var(--ink-muted)]",
              )}
            >
              {n}
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          onClick={playing ? pause : play}
          className="gap-2"
        >
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          {playing ? "Pause" : "Play"}
        </Button>
        <Button type="button" variant="outline" onClick={stop} className="gap-2">
          <Square className="size-4" />
          Stop
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={restart}
          className="gap-2"
        >
          <RotateCcw className="size-4" />
          Restart
        </Button>
      </div>
    </div>
  );
}
