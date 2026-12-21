"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Pause, Play, Upload } from "lucide-react";
import { analyzeBeatBuffer, decodeAudioFile } from "@/lib/audio/bpm";
import { useStudio } from "@/lib/project-store";
import { WaveformCanvas } from "@/components/studio/waveform";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { withBase } from "@/lib/base-path";
import { cn } from "@/lib/utils";

const VOLUME_KEY = "rapgenius-lyric-beat-volume";

export function BeatLoader() {
  const setBeat = useStudio((s) => s.setBeat);
  const analysis = useStudio((s) => s.beatAnalysis);
  const buffer = useStudio((s) => s.beatBuffer);
  const objectUrl = useStudio((s) => s.beatObjectUrl);
  const updateActive = useStudio((s) => s.updateActive);
  const createProject = useStudio((s) => s.createProject);
  const activeId = useStudio((s) => s.activeProjectId);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [bpmEdit, setBpmEdit] = useState("");
  const [halfTime, setHalfTime] = useState(false);
  const [rightsOk, setRightsOk] = useState(false);
  const [volume, setVolume] = useState(0.7);
  const [loop, setLoop] = useState(true);
  const [dragging, setDragging] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef(0);

  useEffect(() => {
    const raw = localStorage.getItem(VOLUME_KEY);
    if (raw == null) return;
    const saved = Number(raw);
    if (Number.isFinite(saved)) setVolume(Math.min(1, Math.max(0, saved)));
  }, []);

  useEffect(() => {
    if (analysis) setBpmEdit(String(analysis.bpm));
  }, [analysis?.bpm, analysis]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.loop = loop;
  }, [volume, loop, objectUrl]);

  useEffect(() => {
    setPlaying(false);
    setProgress(0);
  }, [objectUrl]);

  useEffect(() => {
    const tick = () => {
      const audio = audioRef.current;
      if (audio && analysis) {
        setProgress(audio.currentTime / Math.max(0.001, analysis.durationSec));
        if (!audio.paused) rafRef.current = requestAnimationFrame(tick);
      }
    };
    if (playing) rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [playing, analysis]);

  const onFile = useCallback(
    async (file: File | null) => {
      if (!file) return;
      if (!rightsOk) {
        setError(
          "Confirm you own or have permission to use this audio before importing.",
        );
        return;
      }
      setError(null);
      setBusy(true);
      try {
        if (!activeId) createProject(file.name.replace(/\.[^.]+$/, ""));
        const buf = await decodeAudioFile(file);
        const result = analyzeBeatBuffer(buf, file.name);
        const url = URL.createObjectURL(file);
        setBeat(buf, result, url);
        setBpmEdit(String(result.bpm));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not decode audio");
      } finally {
        setBusy(false);
      }
    },
    [activeId, createProject, setBeat, rightsOk],
  );

  const applyBpm = () => {
    const n = Number(bpmEdit);
    if (!analysis || !buffer || !objectUrl || !Number.isFinite(n) || n < 40 || n > 240) {
      return;
    }
    const beatInterval = 60 / n;
    const beatTimes: number[] = [];
    const offset = analysis.beatTimes[0] || 0;
    for (let t = offset; t < analysis.durationSec; t += beatInterval) {
      beatTimes.push(Number(t.toFixed(4)));
    }
    setBeat(
      buffer,
      {
        ...analysis,
        bpm: Math.round(n),
        beatTimes,
        barTimes: beatTimes.filter((_, i) => i % 4 === 0),
        confidence: Math.min(analysis.confidence, 0.7),
      },
      objectUrl,
    );
    updateActive({ bpmOverride: Math.round(n) });
  };

  const displayBpm = (() => {
    const base = Number(bpmEdit) || analysis?.bpm || 0;
    return halfTime ? Math.round(base / 2) : base;
  })();

  return (
    <div className="space-y-3">
      <div className="panel space-y-3 p-4">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
          Beat
        </div>
        <label className="flex items-start gap-2 text-sm text-[var(--ink-muted)]">
          <input
            type="checkbox"
            className="mt-1"
            checked={rightsOk}
            onChange={(e) => setRightsOk(e.target.checked)}
          />
          <span>
            I confirm that I own or have permission to use this audio for my
            intended purposes. RapGenius does not grant rights to third-party
            beats.{" "}
            <Link href="/copyright" className="text-[var(--amber)] underline">
              Copyright policy
            </Link>
          </span>
        </label>
        <div
          className={cn(
            "flex flex-col gap-3 rounded-lg border border-dashed px-4 py-3 sm:flex-row sm:items-center",
            dragging ? "border-[var(--amber)]" : "border-[var(--line)]",
            rightsOk ? "bg-[var(--bg-elevated)]" : "opacity-50",
          )}
          onDragOver={(e) => {
            e.preventDefault();
            if (rightsOk) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0] || null;
            void onFile(file);
          }}
        >
          <label
            className={cn(
              "flex flex-1 items-center gap-3",
              rightsOk ? "cursor-pointer" : "cursor-not-allowed",
            )}
          >
            <Upload className="h-5 w-5 text-[var(--amber)]" />
            <div>
              <div className="text-sm font-medium">Drop or choose instrumental</div>
              <div className="text-xs text-[var(--ink-muted)]">MP3, WAV · local only</div>
            </div>
            <input
              type="file"
              accept="audio/mpeg,audio/wav,audio/x-wav,audio/mp3,.mp3,.wav"
              className="hidden"
              disabled={!rightsOk || busy}
              onChange={(e) => void onFile(e.target.files?.[0] || null)}
            />
          </label>
          <Button
            size="sm"
            variant="outline"
            disabled={busy || !rightsOk}
            onClick={async () => {
              setBusy(true);
              setError(null);
              try {
                const res = await fetch(withBase("/demo-beat-90bpm.wav"));
                const blob = await res.blob();
                const file = new File([blob], "demo-beat-90bpm.wav", {
                  type: "audio/wav",
                });
                await onFile(file);
              } catch {
                setError("Could not load demo beat");
                setBusy(false);
              }
            }}
          >
            Load demo beat (90 BPM)
          </Button>
        </div>
        {busy && <div className="text-sm text-[var(--amber)]">Analyzing waveform…</div>}
        {error && <div className="text-sm text-[var(--red)]">{error}</div>}
      </div>

      {analysis && objectUrl && (
        <div className="sticky top-0 z-10 panel space-y-3 p-3">
          <WaveformCanvas
            peaks={analysis.peaks}
            beatTimes={analysis.beatTimes}
            durationSec={analysis.durationSec}
            progress={progress}
            height={88}
          />
          <audio
            ref={audioRef}
            src={objectUrl}
            preload="auto"
            onEnded={() => setPlaying(false)}
            className="hidden"
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button
              size="sm"
              className="bg-[var(--amber)] text-[var(--primary-foreground)] hover:bg-[var(--amber-dim)]"
              onClick={() => {
                const audio = audioRef.current;
                if (!audio) return;
                audio.volume = volume;
                audio.loop = loop;
                if (audio.paused) {
                  void audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
                } else {
                  audio.pause();
                  setPlaying(false);
                }
              }}
            >
              {playing ? <Pause className="mr-1 h-4 w-4" /> : <Play className="mr-1 h-4 w-4" />}
              {playing ? "Pause" : "Play beat"}
            </Button>
            <label className="flex min-w-[160px] flex-1 items-center gap-2 text-xs text-[var(--ink-muted)]">
              Volume
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={volume}
                aria-label="Beat volume"
                className="w-full accent-[var(--amber)]"
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setVolume(next);
                  localStorage.setItem(VOLUME_KEY, String(next));
                  if (audioRef.current) audioRef.current.volume = next;
                }}
              />
              <span className="w-8 font-mono text-[var(--ink)]">{Math.round(volume * 100)}</span>
            </label>
            <button
              type="button"
              onClick={() => setLoop((on) => !on)}
              className={cn(
                "rounded-md border px-2.5 py-1.5 text-xs",
                loop
                  ? "border-[var(--amber)] text-[var(--amber)]"
                  : "border-[var(--line)] text-[var(--ink-muted)]",
              )}
            >
              Loop {loop ? "on" : "off"}
            </button>
            <span className="font-mono text-sm text-[var(--ink)]">
              {displayBpm} BPM{halfTime ? " · half-time" : ""}
            </span>
            <span className="text-xs text-[var(--ink-muted)]">
              {analysis.fileName} · {analysis.beatTimes.length} beats
            </span>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-xs text-[var(--ink-muted)]">
              Manual BPM
              <Input
                value={bpmEdit}
                onChange={(e) => setBpmEdit(e.target.value)}
                className="mt-1 w-24 bg-[var(--bg-elevated)]"
              />
            </label>
            <Button size="sm" variant="outline" onClick={applyBpm}>
              Apply
            </Button>
            <Button
              size="sm"
              variant={halfTime ? "default" : "outline"}
              onClick={() => setHalfTime((v) => !v)}
              className={halfTime ? "bg-[var(--amber)] text-[var(--primary-foreground)]" : ""}
            >
              {halfTime ? "Half-time on" : "Half-time off"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
