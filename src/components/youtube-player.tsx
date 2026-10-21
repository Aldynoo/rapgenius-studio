"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import YouTube, { type YouTubeEvent, type YouTubePlayer } from "react-youtube";
import { Button } from "@/components/ui/button";
import { ExternalLink, Pause, Play, RotateCcw, Square } from "lucide-react";

type Props = {
  videoId: string;
  instanceKey?: string;
};

export function YoutubePlayer({ videoId, instanceKey }: Props) {
  const playerRef = useRef<YouTubePlayer | null>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<"api" | "iframe">("api");
  const mountKey = `${videoId}:${instanceKey || "0"}`;

  const origin = useMemo(() => {
    if (typeof window === "undefined") return "";
    return window.location.origin;
  }, []);

  useEffect(() => {
    setReady(false);
    setPlaying(false);
    setMode("api");
    playerRef.current = null;
  }, [mountKey]);

  const onReady = useCallback((e: YouTubeEvent) => {
    playerRef.current = e.target;
    setReady(true);
  }, []);

  const onStateChange = useCallback((e: YouTubeEvent) => {
    setPlaying(e.data === 1);
  }, []);

  const onError = useCallback(() => {
    // Error 150/101/100 etc — fall back to plain iframe, then YouTube link
    setMode("iframe");
    setReady(false);
  }, []);

  const play = () => {
    void playerRef.current?.playVideo();
  };
  const pause = () => {
    void playerRef.current?.pauseVideo();
  };
  const stop = () => {
    void playerRef.current?.stopVideo();
    setPlaying(false);
  };
  const restart = () => {
    void playerRef.current?.seekTo(0, true);
    void playerRef.current?.playVideo();
  };

  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const embedUrl = `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1&playsinline=1${
    origin ? `&origin=${encodeURIComponent(origin)}` : ""
  }`;

  return (
    <div className="space-y-3">
      <div className="player-frame overflow-hidden rounded-xl border border-[var(--ink-line)] bg-black shadow-[0_18px_40px_-24px_rgba(22,24,29,0.55)]">
        {mode === "api" ? (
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
              host: "https://www.youtube-nocookie.com",
              playerVars: {
                rel: 0,
                modestbranding: 1,
                playsinline: 1,
                enablejsapi: 1,
                origin: origin || undefined,
                autoplay: 0,
              },
            }}
          />
        ) : (
          <iframe
            key={`iframe-${mountKey}`}
            src={embedUrl}
            title="YouTube player"
            className="aspect-video h-full w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {mode === "api" ? (
          <>
            <Button
              type="button"
              onClick={playing ? pause : play}
              disabled={!ready}
              className="gap-2"
            >
              {playing ? (
                <Pause className="size-4" />
              ) : (
                <Play className="size-4" />
              )}
              {playing ? "Pause" : "Play"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={stop}
              disabled={!ready}
              className="gap-2"
            >
              <Square className="size-4" />
              Stop
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={restart}
              disabled={!ready}
              className="gap-2"
            >
              <RotateCcw className="size-4" />
              Restart
            </Button>
          </>
        ) : (
          <p className="text-sm text-[var(--ink-muted)]">
            Use the player controls in the video, or open YouTube if it still
            says unavailable (some tracks block embeds).
          </p>
        )}
        <Button asChild className="gap-2 sm:ml-auto">
          <a href={watchUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="size-4" />
            Open on YouTube
          </a>
        </Button>
      </div>
    </div>
  );
}
