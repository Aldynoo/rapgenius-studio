"use client";

import { useMemo, useState } from "react";
import { useActiveProject, useStudio } from "@/lib/project-store";
import {
  generateFlowVariants,
  playFlowGuide,
  type FlowVariant,
  type FlowVariantId,
} from "@/lib/coach/flow-variants";
import { stopGuide, timedWordsFromPlacement } from "@/lib/coach/murmur";
import { analyzeBreathMap } from "@/lib/coach/breath";
import { analyzeEmphasis } from "@/lib/coach/emphasis";
import { buildCoachNotes } from "@/lib/coach/feedback";
import { Button } from "@/components/ui/button";
import { PlannedNote } from "@/components/studio/planned";
import { Headphones, Sparkles, Square } from "lucide-react";
import { cn } from "@/lib/utils";

export function FlowCoachView() {
  const project = useActiveProject();
  const analysis = useStudio((s) => s.beatAnalysis);
  const bpm = project?.bpmOverride || analysis?.bpm || 90;

  const lines = useMemo(
    () =>
      (project?.lyrics || "")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean),
    [project?.lyrics],
  );

  const [barIndex, setBarIndex] = useState(0);
  const [activeId, setActiveId] = useState<FlowVariantId>("original");
  const [compareId, setCompareId] = useState<FlowVariantId>("rhythmic");
  const [auditioning, setAuditioning] = useState(false);
  const [liveWord, setLiveWord] = useState<number | null>(null);
  const [countBeat, setCountBeat] = useState<number | null>(null);
  const [auditionLabel, setAuditionLabel] = useState("");
  const [liveStyle, setLiveStyle] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const updateActive = useStudio((s) => s.updateActive);
  const createProject = useStudio((s) => s.createProject);
  const activeProjectId = useStudio((s) => s.activeProjectId);

  const DEMO_LINE =
    "I've been working every night trying to make it to the top";

  const ensureDemoLyrics = () => {
    if (lines.length) return;
    if (!activeProjectId) createProject("Flow drill");
    updateActive({
      lyrics: `${DEMO_LINE}
Never stopping never falling even when the pressure doesn't stop
They said I'd fold under the weight I told them watch me walk
Now every bar I write is proof I never learned to talk soft`,
    });
  };

  const line = lines[barIndex] || "";
  const variants = useMemo(() => generateFlowVariants(line), [line]);
  const active = variants.find((v) => v.id === activeId) || variants[0];
  const compare = variants.find((v) => v.id === compareId) || variants[1];

  const breath = useMemo(() => analyzeBreathMap(lines, bpm), [lines, bpm]);
  const emphasis = useMemo(() => analyzeEmphasis(lines), [lines]);
  const notes = useMemo(
    () => buildCoachNotes(lines, bpm, breath, emphasis),
    [lines, bpm, breath, emphasis],
  );

  const audition = async (v: FlowVariant) => {
    stopGuide();
    setAudioError(null);
    setAuditioning(true);
    setAuditionLabel(v.title);
    setLiveWord(null);
    setLiveStyle(null);
    setCountBeat(null);
    try {
      await playFlowGuide(v, bpm, {
        onEvent: (ev) => {
          if (ev.kind === "countin" || ev.kind === "beat")
            setCountBeat(ev.beat ?? null);
          if (ev.kind === "word") {
            setLiveWord(ev.wordIndex ?? null);
            setLiveStyle(ev.emphasisStyle || null);
          }
          if (ev.kind === "done") {
            setLiveWord(null);
            setLiveStyle(null);
            setCountBeat(null);
          }
        },
      });
    } catch (e) {
      setAudioError(
        e instanceof Error
          ? e.message
          : "Couldn't play audio. Tap again — unmute the tab if needed.",
      );
    } finally {
      setAuditioning(false);
      setAuditionLabel("");
      setLiveWord(null);
      setLiveStyle(null);
      setCountBeat(null);
    }
  };

  return (
    <div className="space-y-5">
      <header>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="panel-title text-2xl">Flow Coach</h1>
          <span className="rounded-md bg-[var(--amber-soft)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--amber)]">
            Show Me How To Flow
          </span>
        </div>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Real rap pocket: <strong className="text-[var(--ink)]">kick–clap–kick–clap</strong>,
          then beat-locked murmur on top. Emphasis lands as punch / stretch / strong / soft
          so you hear <em>how</em> to say it — not just where.
        </p>
      </header>

      {!lines.length && (
        <div className="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-[var(--ink-muted)]">
            No lyrics yet — load a drill verse to audition kick–clap + murmur, or
            write your own in Lyric Studio.
          </p>
          <Button
            className="bg-[var(--amber)] text-[var(--primary-foreground)]"
            onClick={ensureDemoLyrics}
          >
            Load drill verse
          </Button>
        </div>
      )}

      {audioError && (
        <div className="rounded-lg border border-[var(--red)]/40 bg-[var(--red-soft)] px-3 py-2 text-sm text-[#ffb0b0]">
          {audioError}
        </div>
      )}

      {!!lines.length && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[var(--ink-muted)]">Bar</span>
            {lines.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setBarIndex(i)}
                className={cn(
                  "h-8 min-w-8 rounded-md px-2 font-mono text-xs",
                  barIndex === i
                    ? "bg-[var(--amber)] text-[var(--primary-foreground)]"
                    : "bg-[var(--bg-elevated)] text-[var(--ink-muted)] hover:text-[var(--ink)]",
                )}
              >
                {i + 1}
              </button>
            ))}
            <span className="ml-auto text-xs text-[var(--ink-muted)]">
              {bpm} BPM
            </span>
          </div>

          <div className="panel p-4">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Selected line
              {auditioning && (
                <span className="ml-2 text-[var(--amber)]">
                  · murmuring “{auditionLabel}”
                  {countBeat != null ? ` · count ${countBeat}` : ""}
                </span>
              )}
            </div>
            <p className="mt-2 text-lg font-medium leading-snug text-[var(--ink)]">
              {(active?.placement || []).map((p, i) => (
                <span
                  key={i}
                  className={cn(
                    "mr-1.5 inline-block rounded px-1 transition",
                    liveWord === i && "bg-[var(--amber)] text-[var(--primary-foreground)]",
                    p.emphasis && liveWord !== i && "font-bold text-[var(--amber)]",
                  )}
                >
                  {p.word}
                </span>
              ))}
              {!active?.placement.length && line}
            </p>
            <div className="mt-3 flex gap-1.5 sm:gap-2">
              {[1, 2, 3, 4].map((b) => (
                <div
                  key={b}
                  className={cn(
                    "flex h-12 flex-1 flex-col items-center justify-center rounded-lg font-mono text-[10px]",
                    countBeat === b
                      ? "bg-[var(--amber-soft)] text-[var(--amber)] beat-on"
                      : "bg-[var(--bg-elevated)] text-[var(--ink-muted)]",
                  )}
                >
                  <span className="text-sm font-bold">{b}</span>
                  <span>{b % 2 === 1 ? "KICK" : "CLAP"}</span>
                </div>
              ))}
            </div>
            {liveStyle && (
              <div className="mt-2 rounded-md bg-[var(--amber-soft)] px-3 py-2 text-xs font-semibold text-[var(--amber)]">
                LAND IT — {liveStyle.toUpperCase()}
                {liveStyle === "punch" && ": short, hard, clipped"}
                {liveStyle === "stretch" && ": hold the vowel through the clap"}
                {liveStyle === "strong" && ": lean weight into the word"}
                {liveStyle === "soft" && ": pull back, let the beat speak"}
              </div>
            )}
            {active && (
              <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                {active.placement
                  .filter((p) => p.emphasisStyle)
                  .map((p, i) => (
                    <span
                      key={i}
                      className="rounded bg-[var(--bg-elevated)] px-2 py-1 text-[var(--ink-muted)]"
                    >
                      <span className="font-bold text-[var(--amber)]">{p.word}</span>
                      {" → "}
                      {p.emphasisStyle}
                    </span>
                  ))}
              </div>
            )}
            {active && (
              <SixteenthStrip
                bpm={bpm}
                variantId={active.id}
                placement={active.placement}
                liveWord={liveWord}
              />
            )}
          </div>

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {variants.map((v) => (
              <div
                key={v.id}
                role="button"
                tabIndex={0}
                onClick={() => setActiveId(v.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveId(v.id);
                  }
                }}
                className={cn(
                  "panel cursor-pointer p-4 text-left transition",
                  activeId === v.id
                    ? "border-[var(--amber)] ring-1 ring-[var(--amber)]/40"
                    : "hover:border-[var(--amber)]/30",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="panel-title text-sm">{v.title}</div>
                    <div className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                      {v.tagline}
                    </div>
                  </div>
                  {activeId === v.id && (
                    <Sparkles className="h-4 w-4 shrink-0 text-[var(--amber)]" />
                  )}
                </div>
                <BeatGrid
                  grid={v.grid}
                  placement={v.placement}
                  liveWord={activeId === v.id ? liveWord : null}
                />
                <p className="mt-2 text-xs leading-relaxed text-[var(--ink-muted)]">
                  {v.why}
                </p>
                <p className="mt-1 text-[11px] text-[var(--cyan)]">{v.speedHint}</p>
                <div className="mt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={auditioning}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveId(v.id);
                      void audition(v);
                    }}
                  >
                    <Headphones className="mr-1 h-3.5 w-3.5" />
                    Hear on beat
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {active && (
            <div className="panel flex flex-wrap items-center gap-3 p-4">
              <Button
                disabled={auditioning}
                onClick={() => audition(active)}
                className="bg-[var(--amber)] text-[var(--primary-foreground)] hover:bg-[var(--amber-dim)]"
              >
                <Headphones className="mr-1.5 h-4 w-4" />
                {auditioning
                  ? "Playing grid…"
                  : `Audition “${active.title}” (on-beat)`}
              </Button>
              {auditioning && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    stopGuide();
                    setAuditioning(false);
                  }}
                >
                  <Square className="mr-1 h-3.5 w-3.5" />
                  Stop
                </Button>
              )}
              <div className="text-xs text-[var(--ink-muted)]">
                Count-in already plays kick–clap. Then murmur rides that pocket.
                Watch LAND IT for punch/stretch cues. A/B to compare pockets.
              </div>
            </div>
          )}

          <div className="panel p-4">
            <div className="panel-title text-base">Flow A/B comparison</div>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Hear both murmurs back-to-back and pick the pocket that fits the beat.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {variants.map((v) => (
                <button
                  key={`a-${v.id}`}
                  type="button"
                  onClick={() => setActiveId(v.id)}
                  className={cn(
                    "rounded-md px-2 py-1 text-xs",
                    activeId === v.id
                      ? "bg-[var(--amber-soft)] text-[var(--amber)]"
                      : "bg-[var(--bg-elevated)] text-[var(--ink-muted)]",
                  )}
                >
                  A: {v.title}
                </button>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {variants.map((v) => (
                <button
                  key={`b-${v.id}`}
                  type="button"
                  onClick={() => setCompareId(v.id)}
                  className={cn(
                    "rounded-md px-2 py-1 text-xs",
                    compareId === v.id
                      ? "bg-[var(--cyan-soft)] text-[var(--cyan)]"
                      : "bg-[var(--bg-elevated)] text-[var(--ink-muted)]",
                  )}
                >
                  B: {v.title}
                </button>
              ))}
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {active && (
                <div className="rounded-lg border border-[var(--amber)]/30 bg-[var(--bg-elevated)] p-3">
                  <div className="text-[10px] font-bold uppercase text-[var(--amber)]">
                    Version A — {active.title}
                  </div>
                  <BeatGrid
                    grid={active.grid}
                    placement={active.placement}
                    liveWord={
                      auditionLabel === active.title ? liveWord : null
                    }
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-2"
                    disabled={auditioning}
                    onClick={() => audition(active)}
                  >
                    <Headphones className="mr-1 h-3.5 w-3.5" />
                    Play A
                  </Button>
                </div>
              )}
              {compare && (
                <div className="rounded-lg border border-[var(--cyan)]/30 bg-[var(--bg-elevated)] p-3">
                  <div className="text-[10px] font-bold uppercase text-[var(--cyan)]">
                    Version B — {compare.title}
                  </div>
                  <BeatGrid
                    grid={compare.grid}
                    placement={compare.placement}
                    liveWord={
                      auditionLabel === compare.title ? liveWord : null
                    }
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-2"
                    disabled={auditioning}
                    onClick={() => audition(compare)}
                  >
                    <Headphones className="mr-1 h-3.5 w-3.5" />
                    Play B
                  </Button>
                </div>
              )}
            </div>
            {active && compare && (
              <Button
                className="mt-3 bg-[var(--amber)] text-[var(--primary-foreground)]"
                disabled={auditioning}
                onClick={async () => {
                  await audition(active);
                  await audition(compare);
                }}
              >
                Play A then B
              </Button>
            )}
          </div>

          <div className="panel space-y-2 p-4">
            <div className="panel-title text-base">Coach notes (this verse)</div>
            {notes.map((n) => (
              <div
                key={n.id}
                className={cn(
                  "rounded-md px-3 py-2 text-sm leading-relaxed",
                  n.severity === "warn" && "bg-[var(--red-soft)] text-[#ffb0b0]",
                  n.severity === "tip" && "bg-[var(--amber-soft)] text-[#f5d48a]",
                  n.severity === "info" &&
                    "bg-[var(--bg-elevated)] text-[var(--ink-muted)]",
                )}
              >
                {n.bar != null && (
                  <span className="mr-2 font-mono text-[10px] opacity-70">
                    BAR {n.bar}
                  </span>
                )}
                {n.message}
              </div>
            ))}
          </div>
        </>
      )}

      <PlannedNote>
        Syllable hits are sample-accurate on the Web Audio clock. Optional spoken
        lyric preview and mic-take alignment still need a later STT pipeline.
      </PlannedNote>
    </div>
  );
}

function SixteenthStrip({
  bpm,
  variantId,
  placement,
  liveWord,
}: {
  bpm: number;
  variantId: string;
  placement: FlowVariant["placement"];
  liveWord: number | null;
}) {
  const timed = timedWordsFromPlacement(placement, bpm, variantId);
  const beatSec = 60 / bpm;
  const barSec = beatSec * 4;
  const slots = 16;

  return (
    <div className="mt-3">
      <div className="mb-1 flex justify-between text-[9px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
        <span>16th grid · {variantId}</span>
        <span>hear the holes = different flow</span>
      </div>
      <div className="grid grid-cols-16 gap-0.5" style={{ gridTemplateColumns: "repeat(16, minmax(0, 1fr))" }}>
        {Array.from({ length: slots }, (_, i) => {
          const t0 = (i / slots) * barSec;
          const t1 = ((i + 1) / slots) * barSec;
          const hit = timed.findIndex((w) => w.atSec >= t0 && w.atSec < t1);
          const live = hit >= 0 && liveWord === hit;
          return (
            <div
              key={i}
              className={cn(
                "flex h-8 items-center justify-center rounded-sm text-[8px] sm:h-9 sm:text-[9px]",
                i % 4 === 0 ? "bg-[var(--bg-hover)]" : "bg-[var(--bg-deep)]",
                hit >= 0 && "bg-[var(--amber-soft)] text-[var(--amber)]",
                live && "bg-[var(--amber)] text-[var(--primary-foreground)]",
              )}
              title={hit >= 0 ? timed[hit].word : i % 4 === 0 ? `beat ${(i / 4) + 1}` : "rest"}
            >
              {hit >= 0 ? "●" : i % 4 === 0 ? "|" : ""}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BeatGrid({
  grid,
  placement,
  liveWord,
}: {
  grid: string[][];
  placement: FlowVariant["placement"];
  liveWord?: number | null;
}) {
  const live =
    liveWord != null && liveWord >= 0 ? placement[liveWord] : null;
  return (
    <div className="mt-3 grid grid-cols-4 gap-1">
      {grid.map((cells, i) => {
        const on =
          live && live.beat === i + 1;
        return (
          <div
            key={i}
            className={cn(
              "min-h-[52px] rounded px-1.5 py-1",
              on ? "bg-[var(--amber-soft)]" : "bg-[var(--bg-deep)]",
            )}
          >
            <div className="text-[9px] font-mono text-[var(--ink-muted)]">
              {i + 1}
            </div>
            <div className="text-[11px] leading-snug text-[var(--ink)]">
              {cells.length
                ? cells.map((c, j) => (
                    <span key={j}>
                      {c === "·" ? (
                        <span className="text-[var(--cyan)]"> [pause] </span>
                      ) : c === "—" ? (
                        <span className="text-[var(--ink-muted)]">rest</span>
                      ) : (
                        <span
                          className={
                            placement.some(
                              (p) =>
                                p.beat === i + 1 &&
                                p.emphasis &&
                                p.word.toUpperCase() === c,
                            )
                              ? "font-bold text-[var(--amber)]"
                              : undefined
                          }
                        >
                          {c}{" "}
                        </span>
                      )}
                    </span>
                  ))
                : "—"}
            </div>
          </div>
        );
      })}
    </div>
  );
}
