"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import YouTube, { type YouTubeEvent, type YouTubePlayer } from "react-youtube";
import { Button } from "@/components/ui/button";
import { ExternalSync } from "@/components/external-sync";
import { ExternalLink, Pause, Play, RotateCcw, Square } from "lucide-react";

type Props = {
  videoId: string;
  instanceKey?: string;
  videoTitle?: string;
  firstLyricSec?: number | null;
  onTime?: (time: number, playing: boolean) => void;
};

export function YoutubePlayer({
  videoId,
  instanceKey,
  videoTitle,
  firstLyricSec,
  onTime,
}: Props) {
  const playerRef = useRef<YouTubePlayer | null>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [preferExternal, setPreferExternal] = useState(false);
  const mountKey = `${videoId}:${instanceKey || "0"}`;
  const onTimeRef = useRef(onTime);
  onTimeRef.current = onTime;

  const origin = useMemo(() => {
    if (typeof window === "undefined") return "";
    return window.location.origin;
  }, []);

  useEffect(() => {
    setReady(false);
    setPlaying(false);
    setFailed(false);
    setPreferExternal(false);
    playerRef.current = null;
  }, [mountKey]);

  useEffect(() => {
    if (!ready || failed || preferExternal) return;
    const id = window.setInterval(() => {
      const p = playerRef.current;
      if (!p) return;
      try {
        const t = p.getCurrentTime?.() ?? 0;
        const state = p.getPlayerState?.();
        onTimeRef.current?.(t, state === 1);
      } catch {
        // ignore
      }
    }, 40);
    return () => window.clearInterval(id);
  }, [ready, mountKey, failed, preferExternal]);

  const onReady = useCallback((e: YouTubeEvent) => {
    playerRef.current = e.target;
    setReady(true);
    setFailed(false);
  }, []);

  const onStateChange = useCallback((e: YouTubeEvent) => {
    setPlaying(e.data === 1);
    try {
      onTimeRef.current?.(e.target.getCurrentTime?.() ?? 0, e.data === 1);
    } catch {
      // ignore
    }
  }, []);

  const onError = useCallback(() => {
    setFailed(true);
    setReady(false);
  }, []);

  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;

  if (failed || preferExternal) {
    return (
      <div className="space-y-3">
        <ExternalSync
          watchUrl={watchUrl}
          videoTitle={videoTitle}
          firstLyricSec={firstLyricSec}
          onTime={onTime}
          primary
        />
        {failed && (
          <button
            type="button"
            className="text-xs font-medium text-[var(--accent-ink)] underline-offset-4 hover:underline"
            onClick={() => {
              setFailed(false);
              setPreferExternal(false);
            }}
          >
            Try embedded player again
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="player-frame overflow-hidden rounded-xl border border-[var(--ink-line)] bg-black shadow-[0_18px_40px_-24px_rgba(22,24,29,0.55)]">
        <YouTube
          key={mountKey}
          videoId={videoId}
          className="aspect-video w-full"
          iframeClassName="h-full w-full"
          onReady={onReady}
          onStateChange={onStateChange}
          onError={onError}
          opts={{
            width: "100%",
            height: "100%",
            host: "https://www.youtube.com",
            playerVars: {
              rel: 0,
              modestbranding: 1,
              playsinline: 1,
              enablejsapi: 1,
              origin: origin || undefined,
              autoplay: 0,
              fs: 1,
            },
          }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          onClick={() =>
            playing
              ? void playerRef.current?.pauseVideo()
              : void playerRef.current?.playVideo()
          }
          disabled={!ready}
          className="gap-2"
        >
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          {playing ? "Pause" : "Play"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            void playerRef.current?.stopVideo();
            setPlaying(false);
            onTime?.(0, false);
          }}
          disabled={!ready}
          className="gap-2"
        >
          <Square className="size-4" />
          Stop
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            void playerRef.current?.seekTo(0, true);
            void playerRef.current?.playVideo();
          }}
          disabled={!ready}
          className="gap-2"
        >
          <RotateCcw className="size-4" />
          Restart
        </Button>
        <Button
          type="button"
          variant="outline"
          className="gap-2 sm:ml-auto"
          onClick={() => setPreferExternal(true)}
        >
          <ExternalLink className="size-4" />
          Open in YouTube + sync
        </Button>
      </div>
    </div>
  );
}
