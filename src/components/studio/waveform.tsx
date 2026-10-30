"use client";

import { useEffect, useRef } from "react";

type Props = {
  peaks: number[];
  beatTimes?: number[];
  durationSec?: number;
  progress?: number; // 0–1
  height?: number;
  className?: string;
};

export function WaveformCanvas({
  peaks,
  beatTimes = [],
  durationSec = 1,
  progress = 0,
  height = 96,
  className,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !peaks.length) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = height;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // background
    ctx.fillStyle = "#0e1116";
    ctx.fillRect(0, 0, w, h);

    // beat grid
    ctx.strokeStyle = "rgba(240,162,2,0.18)";
    ctx.lineWidth = 1;
    for (const t of beatTimes) {
      const x = (t / durationSec) * w;
      if (x < 0 || x > w) continue;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    // waveform
    const mid = h / 2;
    const barW = Math.max(1, w / peaks.length);
    for (let i = 0; i < peaks.length; i++) {
      const amp = peaks[i] * (h * 0.42);
      const x = i * barW;
      const played = i / peaks.length <= progress;
      ctx.fillStyle = played ? "#f0a202" : "#3a4558";
      ctx.fillRect(x, mid - amp, Math.max(1, barW - 0.5), amp * 2);
    }

    // playhead
    ctx.strokeStyle = "#3dbbff";
    ctx.lineWidth = 1.5;
    const px = progress * w;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, h);
    ctx.stroke();
  }, [peaks, beatTimes, durationSec, progress, height]);

  return (
    <canvas
      ref={ref}
      className={className}
      style={{ width: "100%", height }}
    />
  );
}
