"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import YouTube, { type YouTubeEvent, type YouTubePlayer } from "react-youtube";
import { Button } from "@/components/ui/button";
import { Pause, Play, RotateCcw, Square } from "lucide-react";

type Props = {
  videoId: string;
};

export function YoutubePlayer({ videoId }: Props) {
  const playerRef = useRef<YouTubePlayer | null>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setReady(false);
    setPlaying(false);
    playerRef.current = null;
  }, [videoId]);

  const onReady = useCallback((e: YouTubeEvent) => {
    playerRef.current = e.target;
    setReady(true);
  }, []);

  const onStateChange = useCallback((e: YouTubeEvent) => {
    // 1 = playing, 2 = paused, 0 = ended
    setPlaying(e.data === 1);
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
