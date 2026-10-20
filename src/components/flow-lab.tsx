"use client";

import { useState, useTransition } from "react";
import { BarTable } from "@/components/bar-table";
import { BeatMetronome } from "@/components/beat-metronome";
import { LyricsPanel } from "@/components/lyrics-panel";
import { SchemePanels } from "@/components/scheme-panels";
import { YoutubePlayer } from "@/components/youtube-player";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { barsToCsv, downloadCsv } from "@/lib/csv";
import type { AnalyzeResult } from "@/lib/types";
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
  const [view, setView] = useState<"grid" | "lyrics">("grid");
  const [pending, startTransition] = useTransition();

  function runAnalyze(payload: Record<string, unknown>) {
    setError(null);
    startTransition(async () => {
      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Something went wrong.");
          if (data.error?.includes("Paste lyrics manually")) {
            setShowManual(true);
          }
          return;
        }
        setResult(data as AnalyzeResult);
        setArtist(data.artist || "");
        setTitle(data.title || "");
        setManualLyrics(data.lyrics || "");
        setView("grid");
      } catch {
        setError("Network error — try again.");
      }
    });
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    runAnalyze({
      url,
      artist: artist || undefined,
      title: title || undefined,
      lyrics: manualLyrics.trim() || undefined,
    });
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 pb-20 pt-8 sm:px-6">
      <header className="hero relative overflow-hidden rounded-2xl px-6 py-10 sm:px-10 sm:py-14">
        <div className="hero-glow" aria-hidden />
        <div className="relative z-10 max-w-2xl">
          <p className="font-[family-name:var(--font-display)] text-5xl font-bold tracking-tight text-[var(--ink)] sm:text-6xl">
            FlowBar
          </p>
          <h1 className="mt-3 text-xl font-medium text-[var(--ink)] sm:text-2xl">
            Hear the bar. See the breath. Write to the beat.
          </h1>
          <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-[var(--ink-muted)]">
            Paste a YouTube link. We detect the song, pull the lyrics, and map
            every line onto a 4-beat grid with rhyme + flow schemes — green
            marks where you can breathe.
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
            Detect & analyze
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

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            value={artist}
            onChange={(e) => setArtist(e.target.value)}
            placeholder="Artist (auto-filled after detect)"
            aria-label="Artist"
          />
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Song title (auto-filled after detect)"
            aria-label="Song title"
          />
        </div>

        <div>
          <button
            type="button"
            className="text-sm font-medium text-[var(--accent-ink)] underline-offset-4 hover:underline"
            onClick={() => setShowManual((v) => !v)}
          >
            {showManual ? "Hide manual lyrics" : "Paste lyrics manually"}
          </button>
          {showManual && (
            <textarea
              value={manualLyrics}
              onChange={(e) => setManualLyrics(e.target.value)}
              rows={8}
              placeholder="One lyric line per bar…"
              className="mt-2 w-full rounded-lg border border-[var(--ink-line)] bg-[var(--sheet)] p-3 font-mono text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            />
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {error}
          </div>
        )}
      </form>

      {result && (
        <div className="space-y-8 animate-in fade-in duration-500">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                Detected track
              </p>
              <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[var(--ink)]">
                {result.artist}{" "}
                <span className="font-normal text-[var(--ink-muted)]">–</span>{" "}
                {result.title}
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                Lyrics via {result.lyricsSource} · {result.bars.length} bars ·
                video “{result.videoTitle}”
              </p>
            </div>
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

          {result.isDemo || !result.videoId ? (
            <BeatMetronome />
          ) : (
            <YoutubePlayer videoId={result.videoId} />
          )}

          <SchemePanels result={result} />

          <div className="w-full space-y-4">
            <div
              role="tablist"
              aria-label="Results view"
              className="flex flex-wrap gap-2"
            >
              <button
                type="button"
                id="view-grid"
                role="tab"
                aria-selected={view === "grid"}
                className={cn(
                  "min-h-11 min-w-[9rem] rounded-lg border px-5 py-2.5 text-sm font-semibold transition-colors",
                  view === "grid"
                    ? "border-[var(--accent-ink)] bg-[var(--accent-ink)] text-white"
                    : "border-[var(--ink-line)] bg-[var(--sheet)] text-[var(--ink)] hover:border-[var(--accent-ink)]",
                )}
                onClick={() => setView("grid")}
              >
                Beat grid
              </button>
              <button
                type="button"
                id="view-lyrics"
                role="tab"
                aria-selected={view === "lyrics"}
                className={cn(
                  "min-h-11 min-w-[9rem] rounded-lg border px-5 py-2.5 text-sm font-semibold transition-colors",
                  view === "lyrics"
                    ? "border-[var(--accent-ink)] bg-[var(--accent-ink)] text-white"
                    : "border-[var(--ink-line)] bg-[var(--sheet)] text-[var(--ink)] hover:border-[var(--accent-ink)]",
                )}
                onClick={() => setView("lyrics")}
              >
                Lyrics + breath
              </button>
            </div>
            {view === "grid" ? (
              <div id="panel-grid">
                <BarTable bars={result.bars} />
              </div>
            ) : (
              <div
                id="panel-lyrics"
                className="rounded-xl border border-[var(--ink-line)] bg-[var(--sheet)] p-4 sm:p-6"
              >
                <LyricsPanel bars={result.bars} />
              </div>
            )}
          </div>
        </div>
      )}

      {!result && !pending && (
        <section className="rounded-xl border border-dashed border-[var(--ink-line)] bg-[var(--sheet)]/70 p-6 text-sm text-[var(--ink-muted)]">
          <p className="font-medium text-[var(--ink)]">How the grid works</p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>Each lyric line becomes one bar (Beat 1–4 + Syllables).</li>
            <li>
              Inside a beat: <code>1</code> one syllable, <code>1 &</code> two,{" "}
              <code>1 & a</code> three, <code>1 e & a</code> four.
            </li>
            <li>Empty beats highlight green — that’s your breath room.</li>
            <li>
              Rhyme letters and flow patterns teach styles without music theory
              jargon.
            </li>
          </ul>
        </section>
      )}
    </div>
  );
}
