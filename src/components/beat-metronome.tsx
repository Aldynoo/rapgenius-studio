"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Pause, Play, RotateCcw, Square } from "lucide-react";

type Props = {
  bpm?: number;
  /** Report song-time seconds so the grid can sync (demo has timed lines from 0). */
  onTime?: (time: number, playing: boolean) => void;
};

export function BeatMetronome({ bpm = 86, onTime }: Props) {
  const [playing, setPlaying] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const startWallRef = useRef(0);
  const offsetRef = useRef(0);
  const onTimeRef = useRef(onTime);
  onTimeRef.current = onTime;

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

  const nowTime = useCallback(() => {
    if (!playing) return offsetRef.current;
    return offsetRef.current + (performance.now() - startWallRef.current) / 1000;
  }, [playing]);

  useEffect(() => {
    if (!playing) return;
    const beatDur = 60 / bpm;
    let lastBeat = -1;
    const tick = () => {
      const t = offsetRef.current + (performance.now() - startWallRef.current) / 1000;
      onTimeRef.current?.(t, true);
      const beatIndex = Math.floor(t / beatDur);
      if (beatIndex !== lastBeat) {
        lastBeat = beatIndex;
        click(beatIndex % 4 === 0);
      }
    };
    tick();
    timerRef.current = window.setInterval(tick, 40);
    return () => clearTimer();
  }, [playing, bpm, click, clearTimer]);

  const play = () => {
    startWallRef.current = performance.now();
    setPlaying(true);
  };
  const pause = () => {
    offsetRef.current = nowTime();
    clearTimer();
    setPlaying(false);
    onTimeRef.current?.(offsetRef.current, false);
  };
  const stop = () => {
    clearTimer();
    offsetRef.current = 0;
    setPlaying(false);
    onTimeRef.current?.(0, false);
  };
  const restart = () => {
    clearTimer();
    offsetRef.current = 0;
    startWallRef.current = performance.now();
    setPlaying(true);
    onTimeRef.current?.(0, true);
  };

  useEffect(() => () => clearTimer(), [clearTimer]);

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-[var(--ink-line)] bg-[var(--sheet)] p-5">
        <p className="text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)]">
          Practice metronome
        </p>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Demo syncs the grid at {bpm} BPM. Paste a YouTube link for a real
          embedded player with lyric timing.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={playing ? pause : play} className="gap-2">
          {playing ? "Pause" : "Play"}
        </Button>
        <Button type="button" variant="outline" onClick={stop}>
          Stop
        </Button>
        <Button type="button" variant="outline" onClick={restart}>
          Restart
        </Button>
      </div>
    </div>
  );
}
