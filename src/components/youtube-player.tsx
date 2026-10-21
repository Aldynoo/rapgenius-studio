"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import YouTube, { type YouTubeEvent, type YouTubePlayer } from "react-youtube";
import { Button } from "@/components/ui/button";
import { ExternalLink, Pause, Play, RotateCcw, Square } from "lucide-react";

type Props = {
  videoId: string;
  instanceKey?: string;
  onTime?: (time: number, playing: boolean) => void;
};

export function YoutubePlayer({ videoId, instanceKey, onTime }: Props) {
  const playerRef = useRef<YouTubePlayer | null>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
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
    playerRef.current = null;
  }, [mountKey]);

  // Poll current time for lyric/beat sync
  useEffect(() => {
    if (!ready) return;
    const id = window.setInterval(() => {
      const p = playerRef.current;
      if (!p) return;
      try {
        const t = p.getCurrentTime?.() ?? 0;
        const state = p.getPlayerState?.();
        const isPlaying = state === 1;
        onTimeRef.current?.(t, isPlaying);
      } catch {
        // ignore
      }
    }, 40);
    return () => window.clearInterval(id);
  }, [ready, mountKey]);

  const onReady = useCallback((e: YouTubeEvent) => {
    playerRef.current = e.target;
    setReady(true);
    setFailed(false);
  }, []);

  const onStateChange = useCallback((e: YouTubeEvent) => {
    const isPlaying = e.data === 1;
    setPlaying(isPlaying);
    try {
      const t = e.target.getCurrentTime?.() ?? 0;
      onTimeRef.current?.(t, isPlaying);
    } catch {
      // ignore
    }
  }, []);

  const onError = useCallback(() => {
    setFailed(true);
    setReady(false);
  }, []);

  const play = () => void playerRef.current?.playVideo();
  const pause = () => void playerRef.current?.pauseVideo();
  const stop = () => {
    void playerRef.current?.stopVideo();
    setPlaying(false);
    onTimeRef.current?.(0, false);
  };
  const restart = () => {
    void playerRef.current?.seekTo(0, true);
    void playerRef.current?.playVideo();
  };

  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;

  return (
    <div className="space-y-3">
      <div className="player-frame overflow-hidden rounded-xl border border-[var(--ink-line)] bg-black shadow-[0_18px_40px_-24px_rgba(22,24,29,0.55)]">
        {!failed ? (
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
        ) : (
          <div className="flex aspect-video flex-col items-center justify-center gap-3 bg-[#111] px-6 text-center">
            <p className="text-sm text-white/90">
              YouTube blocked embedding for this video in this browser.
            </p>
            <p className="text-xs text-white/60">
              Open it on YouTube — or try another upload of the same song
              (official topic / lyric videos often allow embeds).
            </p>
            <Button asChild className="gap-2">
              <a href={watchUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-4" />
                Open on YouTube
              </a>
            </Button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          onClick={playing ? pause : play}
          disabled={!ready || failed}
          className="gap-2"
        >
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          {playing ? "Pause" : "Play"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={stop}
          disabled={!ready || failed}
          className="gap-2"
        >
          <Square className="size-4" />
          Stop
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={restart}
          disabled={!ready || failed}
          className="gap-2"
        >
          <RotateCcw className="size-4" />
          Restart
        </Button>
        <Button asChild variant="outline" className="gap-2 sm:ml-auto">
          <a href={watchUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="size-4" />
            YouTube
          </a>
        </Button>
      </div>
    </div>
  );
}
