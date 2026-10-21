"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { BarTable } from "@/components/bar-table";
import { BeatMetronome } from "@/components/beat-metronome";
import { LyricsPanel } from "@/components/lyrics-panel";
import { LearnPrimer, TeachPanels } from "@/components/teach-panels";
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
  const [view, setView] = useState<"grid" | "lyrics" | "learn">("grid");
  const [pending, startTransition] = useTransition();
  const lastUrlRef = useRef("");

  // When the URL changes to a different video, drop stale overrides so re-detect works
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
    // Never send leftover artist/title/lyrics from a previous song unless
    // the user explicitly opened manual mode for this run.
    runAnalyze({
      url,
      artist: showManual && artist.trim() ? artist.trim() : undefined,
      title: showManual && title.trim() ? title.trim() : undefined,
      lyrics:
        showManual && manualLyrics.trim() ? manualLyrics.trim() : undefined,
    });
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pb-20 pt-8 sm:px-6">
      <header className="hero relative overflow-hidden rounded-2xl px-6 py-10 sm:px-10 sm:py-12">
        <div className="hero-glow" aria-hidden />
        <div className="relative z-10 max-w-2xl">
          <p className="font-[family-name:var(--font-display)] text-5xl font-bold tracking-tight text-[var(--ink)] sm:text-6xl">
            FlowBar
          </p>
          <h1 className="mt-3 text-xl font-medium text-[var(--ink)] sm:text-2xl">
            Learn bars, breath, rhyme, and flow — from any YouTube track.
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[var(--ink-muted)]">
            Paste a link. We pull the lyrics, map each line onto beats 1–4, color
            the rhymes, mark every open 16th where you can breathe, and explain
            the schemes in plain English so you can write your own.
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
            <div className="mt-2 space-y-2">
              <p className="text-xs text-[var(--ink-muted)]">
                Manual fields are only sent when this panel is open — so a new
                YouTube link always re-detects cleanly.
              </p>
              <textarea
                value={manualLyrics}
                onChange={(e) => setManualLyrics(e.target.value)}
                rows={8}
                placeholder="One lyric line per bar…"
                className="w-full rounded-lg border border-[var(--ink-line)] bg-[var(--sheet)] p-3 font-mono text-sm outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              />
            </div>
          )}
        </div>

        {pending && (
          <div className="rounded-lg border border-[var(--ink-line)] bg-[var(--sheet)] px-4 py-3 text-sm text-[var(--ink-muted)]">
            Detecting song & building your lesson…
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
        <div key={result.analyzeId} className="space-y-8 animate-in">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                {result.isDemo ? "Practice lesson" : "Detected track"}
              </p>
              <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[var(--ink)]">
                {result.artist}{" "}
                <span className="font-normal text-[var(--ink-muted)]">–</span>{" "}
                {result.title}
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                Lyrics via {result.lyricsSource} · {result.bars.length} bars ·
                rhyme vibe: {result.rhymeAnalysis.dominantName}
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
            <div className="space-y-2">
              <BeatMetronome />
              <p className="text-xs text-[var(--ink-muted)]">
                Demo uses a metronome. Paste any YouTube link above and hit
                Re-analyze for a real embedded player.
              </p>
            </div>
          ) : (
            <YoutubePlayer
              videoId={result.videoId}
              instanceKey={result.analyzeId}
            />
          )}

          <div className="w-full space-y-4">
            <div
              role="tablist"
              aria-label="Results view"
              className="flex flex-wrap gap-2"
            >
              {(
                [
                  ["grid", "Beat grid"],
                  ["lyrics", "Lyrics + breath"],
                  ["learn", "Rhyme & flow lesson"],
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
              <div id="panel-grid">
                <BarTable bars={result.bars} />
              </div>
            )}
            {view === "lyrics" && (
              <div
                id="panel-lyrics"
                className="rounded-xl border border-[var(--ink-line)] bg-[var(--sheet)] p-4 sm:p-6"
              >
                <LyricsPanel bars={result.bars} />
              </div>
            )}
            {view === "learn" && <TeachPanels result={result} />}
          </div>
        </div>
      )}
    </div>
  );
}
