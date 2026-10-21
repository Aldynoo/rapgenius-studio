"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ExternalLink, Pause, Play, RotateCcw, Square } from "lucide-react";
import { formatTime } from "@/lib/sync";

type Props = {
  watchUrl: string;
  videoTitle?: string;
  /** First lyric timestamp — used when user syncs on the vocals */
  firstLyricSec?: number | null;
  onTime?: (time: number, playing: boolean) => void;
  primary?: boolean;
};

export function ExternalSync({
  watchUrl,
  videoTitle,
  firstLyricSec = 0,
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

  useEffect(() => () => clearTimer(), [clearTimer]);

  const openYoutube = () => {
    window.open(watchUrl, "_blank", "noopener,noreferrer");
    setOpened(true);
  };

  const startAt = (songTime: number) => {
    clearTimer();
    offsetRef.current = Math.max(0, songTime);
    startWallRef.current = performance.now();
    setPlaying(true);
    setOpened(true);
    onTimeRef.current?.(offsetRef.current, true);
  };

  const pause = () => {
    offsetRef.current = nowTime();
    clearTimer();
    setPlaying(false);
    onTimeRef.current?.(offsetRef.current, false);
  };

  const play = () => {
    startWallRef.current = performance.now();
    setPlaying(true);
  };

  const stop = () => {
    clearTimer();
    offsetRef.current = 0;
    setPlaying(false);
    onTimeRef.current?.(0, false);
  };

  const restart = () => startAt(0);

  const lyricAt = firstLyricSec && firstLyricSec > 0 ? firstLyricSec : 0;

  return (
    <div
      className={
        primary
          ? "rounded-xl border border-[var(--ink-line)] bg-[var(--sheet)] p-5"
          : "rounded-xl border border-dashed border-[var(--ink-line)] bg-[var(--sheet-head)] p-4"
      }
    >
      <p className="text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)]">
        Play in YouTube + sync here
      </p>
      <p className="mt-2 text-sm text-[var(--ink)]">
        Open the video in another tab, then sync so our yellow beat matches what
        you hear.
      </p>
      {videoTitle ? (
        <p className="mt-1 text-xs text-[var(--ink-muted)]">{videoTitle}</p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="button" className="gap-2" onClick={openYoutube}>
          <ExternalLink className="size-4" />
          Open on YouTube
        </Button>
        <Button type="button" variant="outline" onClick={() => startAt(0)}>
          Sync at 0:00 (video start)
        </Button>
        {lyricAt > 1 && (
          <Button
            type="button"
            variant="outline"
            onClick={() => startAt(lyricAt)}
          >
            Sync at first lyric ({formatTime(lyricAt)})
          </Button>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          className="gap-2"
          onClick={playing ? pause : play}
          disabled={!opened && !playing && offsetRef.current === 0}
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
          Restart
        </Button>
      </div>

      <ol className="mt-4 list-decimal space-y-1 pl-5 text-xs text-[var(--ink-muted)]">
        <li>Open on YouTube.</li>
        <li>
          If you start from the beginning, click <strong>Sync at 0:00</strong>{" "}
          when you press play.
        </li>
        <li>
          If you jump to the vocals, seek YouTube to{" "}
          <strong>{formatTime(lyricAt)}</strong> and click{" "}
          <strong>Sync at first lyric</strong>.
        </li>
      </ol>
    </div>
  );
}
