"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ExternalLink, Pause, Play, RotateCcw, Square } from "lucide-react";

type Props = {
  watchUrl: string;
  videoTitle?: string;
  /** Called with song-time seconds while external sync is running */
  onTime?: (time: number, playing: boolean) => void;
  /** If true, show as primary (embed failed). If false, optional helper. */
  primary?: boolean;
};

/**
 * When YouTube blocks the embed, open the video in another tab/window
 * and sync FlowBar's beat grid from a local clock the user starts.
 */
export function ExternalSync({
  watchUrl,
  videoTitle,
  onTime,
  primary = true,
}: Props) {
  const [playing, setPlaying] = useState(false);
  const [opened, setOpened] = useState(false);
  const startWallRef = useRef(0);
  const offsetRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const onTimeRef = useRef(onTime);
  onTimeRef.current = onTime;
  const ytWindowRef = useRef<Window | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current != null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const nowTime = useCallback(() => {
    if (!playing) return offsetRef.current;
    return offsetRef.current + (performance.now() - startWallRef.current) / 1000;
  }, [playing]);

  useEffect(() => {
    if (!playing) return;
    const tick = () => {
      const t =
        offsetRef.current + (performance.now() - startWallRef.current) / 1000;
      onTimeRef.current?.(t, true);
    };
    tick();
    timerRef.current = window.setInterval(tick, 40);
    return () => clearTimer();
  }, [playing, clearTimer]);

  // When user comes back from the YouTube tab, remind them to sync
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "visible" && opened && !playing) {
        // no-op; UI already shows Sync button
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [opened, playing]);

  useEffect(() => () => clearTimer(), [clearTimer]);

  const openYoutube = () => {
    ytWindowRef.current = window.open(watchUrl, "_blank", "noopener,noreferrer");
    setOpened(true);
  };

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

  /** Sync assuming YouTube is at 0:00 / song start right now */
  const syncFromStart = () => {
    clearTimer();
    offsetRef.current = 0;
    startWallRef.current = performance.now();
    setPlaying(true);
    setOpened(true);
    onTimeRef.current?.(0, true);
  };

  return (
    <div
      className={
        primary
          ? "rounded-xl border border-[var(--ink-line)] bg-[var(--sheet)] p-5"
          : "rounded-xl border border-dashed border-[var(--ink-line)] bg-[var(--sheet-head)] p-4"
      }
    >
      <p className="text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)]">
        {primary ? "Play in YouTube + sync here" : "Optional: other tab sync"}
      </p>
      <p className="mt-2 text-sm text-[var(--ink)]">
        {primary
          ? "This video will not embed here. Open it in YouTube, start the song, then hit Sync so the yellow beat follows."
          : "Prefer listening in another tab? Open YouTube, then Sync when the track starts."}
      </p>
      {videoTitle ? (
        <p className="mt-1 text-xs text-[var(--ink-muted)]">{videoTitle}</p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="button" className="gap-2" onClick={openYoutube}>
          <ExternalLink className="size-4" />
          Open on YouTube
        </Button>
        <Button type="button" variant="outline" onClick={syncFromStart}>
          Sync now (song at start)
        </Button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          className="gap-2"
          onClick={playing ? pause : play}
        >
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          {playing ? "Pause grid" : "Resume grid"}
        </Button>
        <Button type="button" variant="outline" className="gap-2" onClick={stop}>
          <Square className="size-4" />
          Stop
        </Button>
        <Button
          type="button"
          variant="outline"
          className="gap-2"
          onClick={restart}
        >
          <RotateCcw className="size-4" />
          Restart sync
        </Button>
      </div>

      <ol className="mt-4 list-decimal space-y-1 pl-5 text-xs text-[var(--ink-muted)]">
        <li>Click Open on YouTube (new tab).</li>
        <li>Press play on the video at the beginning (or seek to 0:00).</li>
        <li>
          Switch back here and click <strong>Sync now</strong> on the first beat
          — the grid will track from there.
        </li>
      </ol>
    </div>
  );
}
