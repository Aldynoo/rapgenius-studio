"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { analyzeBeatBuffer, decodeAudioFile } from "@/lib/audio/bpm";
import { useStudio } from "@/lib/project-store";
import { WaveformCanvas } from "@/components/studio/waveform";
import { Button } from "@/components/ui/button";
import { withBase } from "@/lib/base-path";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Pause, Play, Upload } from "lucide-react";

export function BeatAnalyzerView() {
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
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (analysis) setBpmEdit(String(analysis.bpm));
  }, [analysis?.bpm, analysis]);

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
        setProgress(0);
        setPlaying(false);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not decode audio");
      } finally {
        setBusy(false);
      }
    },
    [activeId, createProject, setBeat, rightsOk],
  );

  useEffect(() => {
    const tick = () => {
      const a = audioRef.current;
      if (a && analysis) {
        setProgress(a.currentTime / Math.max(0.001, analysis.durationSec));
        if (!a.paused) rafRef.current = requestAnimationFrame(tick);
      }
    };
    if (playing) rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [playing, analysis]);

  const displayBpm = (() => {
    const base = Number(bpmEdit) || analysis?.bpm || 0;
    return halfTime ? Math.round(base / 2) : base;
  })();

  const applyBpm = () => {
    const n = Number(bpmEdit);
    if (!analysis || !buffer || !Number.isFinite(n) || n < 40 || n > 240) return;
    const beatInterval = 60 / n;
    const beatTimes: number[] = [];
    const offset = analysis.beatTimes[0] || 0;
    for (let t = offset; t < analysis.durationSec; t += beatInterval) {
      beatTimes.push(Number(t.toFixed(4)));
    }
    if (!objectUrl) return;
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

  return (
    <div className="space-y-5">
      <header>
        <h1 className="panel-title text-2xl">Beat Analyzer</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Upload MP3/WAV. BPM and beat grid come from onset-strength autocorrelation
          in the browser — adjustable by hand.
        </p>
      </header>

      <div className="panel space-y-4 p-4">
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
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <label
            className={`flex items-center gap-3 rounded-lg border border-dashed border-[var(--line)] bg-[var(--bg-elevated)] px-4 py-3 transition ${rightsOk ? "cursor-pointer hover:border-[var(--amber)]/50" : "cursor-not-allowed opacity-50"}`}
          >
            <Upload className="h-5 w-5 text-[var(--amber)]" />
            <div>
              <div className="text-sm font-medium">
                Drop or choose instrumental
              </div>
              <div className="text-xs text-[var(--ink-muted)]">
                MP3, WAV · local only
              </div>
            </div>
            <input
              type="file"
              accept="audio/mpeg,audio/wav,audio/x-wav,audio/mp3,.mp3,.wav"
              className="hidden"
              disabled={!rightsOk || busy}
              onChange={(e) => onFile(e.target.files?.[0] || null)}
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
          {busy && (
            <div className="text-sm text-[var(--amber)]">Analyzing waveform…</div>
          )}
          {error && <div className="text-sm text-[var(--red)]">{error}</div>}
        </div>
      </div>

      {analysis && objectUrl && (
        <>
          <div className="panel overflow-hidden p-3">
            <WaveformCanvas
              peaks={analysis.peaks}
              beatTimes={analysis.beatTimes}
              durationSec={analysis.durationSec}
              progress={progress}
              height={120}
            />
            <audio
              ref={audioRef}
              src={objectUrl}
              onEnded={() => setPlaying(false)}
              className="hidden"
            />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                onClick={() => {
                  const a = audioRef.current;
                  if (!a) return;
                  if (a.paused) {
                    void a.play();
                    setPlaying(true);
                  } else {
                    a.pause();
                    setPlaying(false);
                  }
                }}
                className="bg-[var(--amber)] text-[var(--primary-foreground)] hover:bg-[var(--amber-dim)]"
              >
                {playing ? (
                  <Pause className="mr-1 h-4 w-4" />
                ) : (
                  <Play className="mr-1 h-4 w-4" />
                )}
                {playing ? "Pause" : "Play"}
              </Button>
              <div className="font-mono text-sm text-[var(--ink)]">
                {displayBpm} BPM
                {halfTime ? " (half-time feel)" : ""}
              </div>
              <div className="text-xs text-[var(--ink-muted)]">
                conf. {Math.round(analysis.confidence * 100)}% ·{" "}
                {analysis.durationSec.toFixed(1)}s · {analysis.fileName}
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="panel space-y-2 p-4">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Manual BPM
              </div>
              <div className="flex gap-2">
                <Input
                  value={bpmEdit}
                  onChange={(e) => setBpmEdit(e.target.value)}
                  className="bg-[var(--bg-elevated)]"
                />
                <Button size="sm" variant="outline" onClick={applyBpm}>
                  Apply
                </Button>
              </div>
            </div>
            <div className="panel space-y-2 p-4">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Feel
              </div>
              <Button
                size="sm"
                variant={halfTime ? "default" : "outline"}
                onClick={() => setHalfTime((v) => !v)}
                className={halfTime ? "bg-[var(--amber)] text-[var(--primary-foreground)]" : ""}
              >
                {halfTime ? "Half-time ON" : "Half-time OFF"}
              </Button>
              <p className="text-xs text-[var(--ink-muted)]">
                Double-time coaching uses 2× rate in Flow Coach without rewriting the grid.
              </p>
            </div>
            <div className="panel space-y-2 p-4">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Grid
              </div>
              <p className="text-sm text-[var(--ink)]">
                {analysis.beatTimes.length} beats · {analysis.barTimes.length} bars
              </p>
              <p className="text-xs text-[var(--ink-muted)]">
                Amber lines on the waveform mark detected beats. Correct BPM if the grid drifts.
              </p>
            </div>
          </div>
        </>
      )}

      {!analysis && (
        <div className="panel p-8 text-center text-sm text-[var(--ink-muted)]">
          No beat loaded yet. Upload an instrumental to unlock the grid, Flow Coach tempo, and recording backing track.
        </div>
      )}
    </div>
  );
}
