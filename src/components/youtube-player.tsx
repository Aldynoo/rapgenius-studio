"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import YouTube, { type YouTubeEvent, type YouTubePlayer } from "react-youtube";
import { Button } from "@/components/ui/button";
import { ExternalLink, Pause, Play, RotateCcw, Square } from "lucide-react";

type Props = {
  videoId: string;
};

export function YoutubePlayer({ videoId }: Props) {
  const playerRef = useRef<YouTubePlayer | null>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [embedError, setEmbedError] = useState(false);

  useEffect(() => {
    setReady(false);
    setPlaying(false);
    setEmbedError(false);
    playerRef.current = null;
  }, [videoId]);

  const onReady = useCallback((e: YouTubeEvent) => {
    playerRef.current = e.target;
    setReady(true);
  }, []);

  const onStateChange = useCallback((e: YouTubeEvent) => {
    setPlaying(e.data === 1);
  }, []);

  const onError = useCallback(() => {
    setEmbedError(true);
    setReady(false);
  }, []);

  const play = () => playerRef.current?.playVideo();
  const pause = () => playerRef.current?.pauseVideo();
  const stop = () => {
    playerRef.current?.stopVideo();
    setPlaying(false);
  };
  const restart = () => {
    playerRef.current?.seekTo(0, true);
    playerRef.current?.playVideo();
  };

  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;

  if (embedError) {
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-[var(--ink-line)] bg-[var(--sheet)] p-6">
          <p className="font-medium text-[var(--ink)]">
            This video couldn’t be embedded here
          </p>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Open it on YouTube while you read the beat grid — Play/Pause still
            won’t control an external tab, but the analysis below is ready.
          </p>
          <Button asChild variant="outline" className="mt-4 gap-2">
            <a href={watchUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-4" />
              Open on YouTube
            </a>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="player-frame overflow-hidden rounded-xl border border-[var(--ink-line)] bg-black shadow-[0_20px_50px_-28px_rgba(12,40,36,0.55)]">
        <YouTube
          key={videoId}
          videoId={videoId}
          className="aspect-video w-full"
          iframeClassName="h-full w-full"
          onReady={onReady}
          onStateChange={onStateChange}
          onError={onError}
          opts={{
            width: "100%",
            height: "100%",
            playerVars: {
              rel: 0,
              modestbranding: 1,
              playsinline: 1,
            },
          }}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          onClick={playing ? pause : play}
          disabled={!ready}
          className="gap-2"
        >
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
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
      </div>
    </div>
  );
}
