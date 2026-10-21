"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { BarTable } from "@/components/bar-table";
import { BeatMetronome } from "@/components/beat-metronome";
import { BeatPulse } from "@/components/beat-pulse";
import { LyricsPanel } from "@/components/lyrics-panel";
import { LearnPrimer, TeachPanels } from "@/components/teach-panels";
import { YoutubePlayer } from "@/components/youtube-player";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { barsToCsv, downloadCsv } from "@/lib/csv";
import { phaseFromTime } from "@/lib/sync";
import type { AnalyzeResult, PlaybackPhase } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Download, Loader2, Sparkles, Wand2 } from "lucide-react";

export function FlowLab() {
  const [url, setUrl] = useState("");
  const [artist, setArtist] = useState("");
  const [title, setTitle] = useState("");
  const [manualLyrics, setManualLyrics] = useState("");
  const [showManual, setShowManual] = useState(false);
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<"grid" | "lyrics" | "learn">("grid");
  const [pending, startTransition] = useTransition();
  const [currentTime, setCurrentTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [bpmOverride, setBpmOverride] = useState("");
  const lastUrlRef = useRef("");

  useEffect(() => {
    const next = url.trim();
    if (!next || next === lastUrlRef.current) return;
    if (lastUrlRef.current && next !== lastUrlRef.current) {
      setArtist("");
      setTitle("");
      setManualLyrics("");
      setShowManual(false);
      setError(null);
    }
    lastUrlRef.current = next;
  }, [url]);

  function runAnalyze(payload: Record<string, unknown>) {
    setError(null);
    setResult(null);
    setView("grid");
    setCurrentTime(0);
    setPlaying(false);
    setBpmOverride("");
    startTransition(async () => {
      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Something went wrong.");
          if (String(data.error || "").toLowerCase().includes("lyrics")) {
            setShowManual(true);
          }
          return;
        }
        setResult(data as AnalyzeResult);
        setArtist(data.artist || "");
        setTitle(data.title || "");
        setManualLyrics(data.lyrics || "");
        if (typeof payload.url === "string") {
          lastUrlRef.current = payload.url.trim();
        }
      } catch {
        setError("Network error — try again.");
      }
    });
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    runAnalyze({
      url,
      artist: showManual && artist.trim() ? artist.trim() : undefined,
      title: showManual && title.trim() ? title.trim() : undefined,
      lyrics:
        showManual && manualLyrics.trim() ? manualLyrics.trim() : undefined,
    });
  }

  const bpm = useMemo(() => {
    const override = Number(bpmOverride);
    if (override >= 55 && override <= 200) return override;
    return result?.bpm || 90;
  }, [bpmOverride, result?.bpm]);

  const phase: PlaybackPhase | null = useMemo(() => {
    if (!result) return null;
    return phaseFromTime(
      currentTime,
      result.timedLines,
      bpm,
      result.timedLines?.[0]?.startSec ?? 0,
      result.bars.length,
    );
  }, [result, currentTime, bpm]);

  const onTime = (time: number, isPlaying: boolean) => {
    setCurrentTime(time);
    setPlaying(isPlaying);
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pb-20 pt-8 sm:px-6">
      <header className="hero relative overflow-hidden rounded-2xl px-6 py-10 sm:px-10 sm:py-12">
        <div className="hero-glow" aria-hidden />
        <div className="relative z-10 max-w-2xl">
          <p className="font-[family-name:var(--font-display)] text-5xl font-bold tracking-tight text-[var(--ink)] sm:text-6xl">
            FlowBar
          </p>
          <h1 className="mt-3 text-xl font-medium text-[var(--ink)] sm:text-2xl">
            Play the song. Watch the beat. Write in the pocket.
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[var(--ink-muted)]">
            Yellow shows where you are in the bar. Bold words are strong hits.
            Sky badges are breath. Colored words in the lyrics are the rhymes.
          </p>
        </div>
        <div className="hero-wave" aria-hidden />
      </header>

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=…"
            className="h-12 flex-1 border-[var(--ink-line)] bg-[var(--sheet)] text-base"
            aria-label="YouTube link"
          />
          <Button
            type="submit"
            disabled={pending || !url.trim()}
            className="h-12 gap-2 px-6"
          >
            {pending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Wand2 className="size-4" />
            )}
            {result ? "Re-analyze" : "Detect & analyze"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            className="h-12 gap-2"
            onClick={() => runAnalyze({ demo: true })}
          >
            <Sparkles className="size-4" />
            Try demo
          </Button>
        </div>

        {(result || showManual) && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              placeholder="Artist"
              aria-label="Artist"
              disabled={!showManual && !!result}
            />
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Song title"
              aria-label="Song title"
              disabled={!showManual && !!result}
            />
          </div>
        )}

        <div>
          <button
            type="button"
            className="text-sm font-medium text-[var(--accent-ink)] underline-offset-4 hover:underline"
            onClick={() => setShowManual((v) => !v)}
          >
            {showManual
              ? "Using manual overrides (click to hide)"
              : "Fix artist / title / paste lyrics manually"}
          </button>
          {showManual && (
            <textarea
              value={manualLyrics}
              onChange={(e) => setManualLyrics(e.target.value)}
              rows={8}
              placeholder="One lyric line per bar…"
              className="mt-2 w-full rounded-lg border border-[var(--ink-line)] bg-[var(--sheet)] p-3 font-mono text-sm outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            />
          )}
        </div>

        {pending && (
          <div className="rounded-lg border border-[var(--ink-line)] bg-[var(--sheet)] px-4 py-3 text-sm text-[var(--ink-muted)]">
            Detecting song, lyrics timing, and beat map…
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {error}
          </div>
        )}
      </form>

      {!result && !pending && <LearnPrimer />}

      {result && (
        <div key={result.analyzeId} className="space-y-6 animate-in">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                {result.isDemo ? "Practice lesson" : "Detected track"}
              </p>
              <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[var(--ink)]">
                {result.artist} – {result.title}
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                {result.lyricsSource} · {result.bars.length} bars ·{" "}
                {result.hasSync ? "line-sync on" : "BPM count"} · ~{bpm} BPM
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                BPM
                <Input
                  value={bpmOverride || String(result.bpm || bpm)}
                  onChange={(e) => setBpmOverride(e.target.value)}
                  className="h-9 w-20"
                  inputMode="numeric"
                />
              </label>
              <Button
                type="button"
                variant="outline"
                className="gap-2"
                onClick={() =>
                  downloadCsv(
                    `${result.artist}-${result.title}-flowbar.csv`
                      .replace(/[^\w.-]+/g, "_")
                      .toLowerCase(),
                    barsToCsv(result.bars),
                  )
                }
              >
                <Download className="size-4" />
                Export CSV
              </Button>
            </div>
          </div>

          {result.isDemo || !result.videoId ? (
            <BeatMetronome bpm={bpm} onTime={onTime} />
          ) : (
            <YoutubePlayer
              videoId={result.videoId}
              instanceKey={result.analyzeId}
              videoTitle={`${result.artist} – ${result.title}`}
              firstLyricSec={result.timedLines?.[0]?.startSec ?? null}
              onTime={onTime}
            />
          )}

          <BeatPulse
            phase={phase}
            playing={playing}
            bpm={bpm}
            hasSync={result.hasSync}
            barLabel={
              phase && phase.barIndex >= 0
                ? `Line ${phase.barIndex + 1}/${result.bars.length}`
                : playing
                  ? "Intro"
                  : undefined
            }
            lyricPreview={
              phase && phase.barIndex >= 0
                ? result.bars[phase.barIndex]?.line
                : undefined
            }
          />

          <div className="w-full space-y-4">
            <div role="tablist" className="flex flex-wrap gap-2">
              {(
                [
                  ["grid", "Beat grid"],
                  ["lyrics", "Lyrics"],
                  ["learn", "Write on beat"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={view === id}
                  className={cn(
                    "min-h-11 min-w-[9rem] rounded-lg border px-5 py-2.5 text-sm font-semibold transition-colors",
                    view === id
                      ? "border-[var(--accent-ink)] bg-[var(--accent-ink)] text-white"
                      : "border-[var(--ink-line)] bg-[var(--sheet)] text-[var(--ink)] hover:border-[var(--accent-ink)]",
                  )}
                  onClick={() => setView(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            {view === "grid" && (
              <BarTable bars={result.bars} phase={phase} playing={playing} />
            )}
            {view === "lyrics" && (
              <div className="rounded-xl border border-[var(--ink-line)] bg-[var(--sheet)] p-4 sm:p-6">
                <LyricsPanel
                  bars={result.bars}
                  phase={phase}
                  playing={playing}
                />
              </div>
            )}
            {view === "learn" && <TeachPanels result={result} />}
          </div>
        </div>
      )}
    </div>
  );
}
