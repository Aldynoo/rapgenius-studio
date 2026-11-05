"use client";

import { useMemo, useRef, useState } from "react";
import { useActiveProject, useStudio } from "@/lib/project-store";
import {
  analyzeBreathMap,
  breathLabel,
  type BreathKind,
} from "@/lib/coach/breath";
import { tokenizeLine, countSyllables } from "@/lib/syllables";
import {
  playMurmurGuide,
  stopGuide,
  timedWordsWithBreath,
} from "@/lib/coach/murmur";
import { Button } from "@/components/ui/button";
import { Headphones, Square } from "lucide-react";
import { cn } from "@/lib/utils";

const EXERCISES = [
  {
    id: "long",
    title: "Long phrase hold",
    body: "At your session BPM, speak one 12–16 syllable line on a single breath. Rest two bars. Repeat ×4.",
    tip: "If you gasp mid-word, shorten the line or take the FULL BREATH earlier.",
  },
  {
    id: "recovery",
    title: "Recovery between bars",
    body: "Rap bar 1, full breath on the bar line, bar 2 immediately. Goal: no gasp mid-word.",
    tip: "Use Hear bar on consecutive bars to practice the handoff.",
  },
  {
    id: "exhale",
    title: "Controlled exhalation",
    body: "Hiss a steady “sss” for one full bar (4 beats). Keep volume flat — builds support for dense bars.",
    tip: "Then immediately murmur the densest bar in your verse.",
  },
  {
    id: "fast",
    title: "Clarity under speed",
    body: "Take your densest bar, deliver at written tempo, then use Flow Coach double-time murmur.",
    tip: "Breath before the rush — never after you're already late.",
  },
];

function chipClass(kind: BreathKind) {
  switch (kind) {
    case "full":
      return "breath-full";
    case "quick":
      return "breath-quick";
    case "optional":
      return "breath-optional";
    case "hard":
      return "breath-hard";
  }
}

export function BreathCoachView() {
  const project = useActiveProject();
  const analysis = useStudio((s) => s.beatAnalysis);
  const bpm = project?.bpmOverride || analysis?.bpm || 90;
  const [exercise, setExercise] = useState(EXERCISES[0].id);
  const [playingBar, setPlayingBar] = useState<number | null>(null);
  const [liveWord, setLiveWord] = useState<number | null>(null);
  const [liveBreath, setLiveBreath] = useState<string | null>(null);
  const [playingAll, setPlayingAll] = useState(false);
  const verseAbort = useRef(false);

  const lines = useMemo(
    () =>
      (project?.lyrics || "")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean),
    [project?.lyrics],
  );
  const map = useMemo(() => analyzeBreathMap(lines, bpm), [lines, bpm]);

  const avgDemand =
    map.length === 0
      ? 0
      : map.reduce((a, r) => a + r.demand, 0) / map.length;

  const hearBar = async (lineIndex: number) => {
    stopGuide();
    const row = map[lineIndex];
    if (!row) return;
    const words = tokenizeLine(row.text);
    const timed = timedWordsWithBreath(
      words,
      bpm,
      row.marks.map((m) => ({
        afterWordIndex: m.afterWordIndex,
        kind: m.kind,
      })),
    );
    setPlayingBar(lineIndex);
    setLiveWord(null);
    setLiveBreath(null);
    try {
      await playMurmurGuide({
        bpm,
        words: timed,
        metronome: true,
        onEvent: (ev) => {
          if (ev.kind === "breath") setLiveBreath(ev.breath || null);
          if (ev.kind === "word") {
            setLiveBreath(null);
            setLiveWord(ev.wordIndex ?? null);
          }
          if (ev.kind === "done") {
            setLiveWord(null);
            setLiveBreath(null);
          }
        },
      });
    } finally {
      setPlayingBar(null);
      setLiveWord(null);
      setLiveBreath(null);
    }
  };

  const hearVerse = async () => {
    verseAbort.current = false;
    setPlayingAll(true);
    try {
      for (let i = 0; i < map.length; i++) {
        if (verseAbort.current) break;
        await hearBar(i);
      }
    } finally {
      setPlayingAll(false);
    }
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="panel-title text-2xl">Breath Coach</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Kick–clap pocket under the bar. Breaths are loud whooshes + chirps
          (double chirp = full, single = quick) with a carved silent gap — you
          should <em>feel</em> when to inhale, not squint for a badge.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="panel p-4">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Avg breath demand
          </div>
          <div className="mt-1 text-2xl font-semibold text-[var(--amber)]">
            {Math.round(avgDemand * 100)}%
          </div>
        </div>
        <div className="panel p-4">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            High-demand bars
          </div>
          <div className="mt-1 text-2xl font-semibold text-[var(--red)]">
            {map.filter((m) => m.hard).length}
          </div>
        </div>
        <div className="panel flex items-center gap-2 p-4">
          <Button
            size="sm"
            disabled={!map.length || playingBar != null || playingAll}
            onClick={() => void hearVerse()}
            className="bg-[var(--amber)] text-[var(--primary-foreground)]"
          >
            <Headphones className="mr-1 h-3.5 w-3.5" />
            Hear full verse
          </Button>
          {(playingBar != null || playingAll) && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                verseAbort.current = true;
                stopGuide();
                setPlayingBar(null);
                setPlayingAll(false);
              }}
            >
              <Square className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-[11px]">
        {(
          [
            ["full", "Full breath"],
            ["quick", "Quick breath"],
            ["optional", "Optional pause"],
            ["hard", "High demand"],
          ] as const
        ).map(([k, label]) => (
          <span
            key={k}
            className={cn("rounded-md px-2 py-1 font-semibold", chipClass(k))}
          >
            {label}
          </span>
        ))}
      </div>

      {!lines.length && (
        <div className="panel p-6 text-sm text-[var(--ink-muted)]">
          Add lyrics in Lyric Studio to generate a breath map.
        </div>
      )}

      <div className="space-y-3">
        {map.map((row) => {
          const words = tokenizeLine(row.text);
          const after = new Map(row.marks.map((m) => [m.afterWordIndex, m]));
          const active = playingBar === row.lineIndex;
          return (
            <div
              key={row.lineIndex}
              className={cn(
                "panel p-4",
                active && "border-[var(--cyan)]/50 ring-1 ring-[var(--cyan)]/30",
              )}
            >
              <div className="mb-2 flex flex-wrap items-center gap-2 text-[11px] text-[var(--ink-muted)]">
                <span className="font-mono">Bar {row.lineIndex + 1}</span>
                <span>{row.syllables} syllables</span>
                <span>demand {Math.round(row.demand * 100)}%</span>
                <div className="ml-auto h-1.5 w-24 overflow-hidden rounded-full bg-[var(--bg-deep)]">
                  <div
                    className={cn(
                      "h-full rounded-full",
                      row.hard ? "bg-[var(--red)]" : "bg-[var(--cyan)]",
                    )}
                    style={{ width: `${Math.round(row.demand * 100)}%` }}
                  />
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={playingBar != null}
                  onClick={() => void hearBar(row.lineIndex)}
                >
                  <Headphones className="mr-1 h-3.5 w-3.5" />
                  {active ? "Playing…" : "Hear bar"}
                </Button>
              </div>
              {active && liveBreath && (
                <div
                  className={cn(
                    "mb-3 animate-pulse rounded-xl px-4 py-3 text-center text-sm font-black uppercase tracking-[0.14em]",
                    liveBreath === "full" && "breath-full text-base",
                    liveBreath === "quick" && "breath-quick",
                    liveBreath === "optional" && "breath-optional",
                  )}
                >
                  {liveBreath === "full" && "◉ FULL BREATH — fill the lungs now"}
                  {liveBreath === "quick" && "▸ QUICK BREATH — sniff & go"}
                  {liveBreath === "optional" && "· optional air — only if you need it"}
                </div>
              )}
              <p className="text-sm leading-relaxed">
                {after.has(-1) && (
                  <span
                    className={cn(
                      "mr-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold",
                      chipClass(after.get(-1)!.kind),
                      active && liveBreath === after.get(-1)!.kind && "ring-2 ring-white/40",
                    )}
                    title={after.get(-1)!.reason}
                  >
                    {breathLabel(after.get(-1)!.kind)}
                  </span>
                )}
                {words.map((w, i) => (
                  <span key={i}>
                    <span
                      className={cn(
                        "rounded px-0.5",
                        active && liveWord === i && "bg-[var(--cyan)] text-[var(--bg-deep)]",
                      )}
                    >
                      {w}{" "}
                    </span>
                    {after.has(i) && after.get(i)!.kind !== "hard" && (
                      <span
                        className={cn(
                          "mx-0.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold",
                          chipClass(after.get(i)!.kind),
                        )}
                        title={after.get(i)!.reason}
                      >
                        {breathLabel(after.get(i)!.kind)}
                      </span>
                    )}
                  </span>
                ))}
                {row.hard && (
                  <span
                    className={cn(
                      "ml-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold",
                      chipClass("hard"),
                    )}
                  >
                    HIGH DEMAND
                  </span>
                )}
              </p>
              <ul className="mt-2 space-y-1">
                {row.marks.map((m, mi) => (
                  <li
                    key={mi}
                    className="text-xs leading-relaxed text-[var(--ink-muted)]"
                  >
                    · {m.reason}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="panel p-4">
        <div className="panel-title text-base">Breath training</div>
        <div className="mt-3 flex flex-wrap gap-2">
          {EXERCISES.map((ex) => (
            <Button
              key={ex.id}
              size="sm"
              variant={exercise === ex.id ? "default" : "outline"}
              onClick={() => setExercise(ex.id)}
              className={
                exercise === ex.id
                  ? "bg-[var(--amber)] text-[var(--primary-foreground)]"
                  : ""
              }
            >
              {ex.title}
            </Button>
          ))}
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[var(--ink)]">
          {EXERCISES.find((e) => e.id === exercise)?.body}
        </p>
        <p className="mt-1 text-xs text-[var(--cyan)]">
          {EXERCISES.find((e) => e.id === exercise)?.tip}
        </p>
        {lines[0] && (
          <p className="mt-2 font-mono text-xs text-[var(--ink-muted)]">
            Drill line: {lines[0]} (
            {tokenizeLine(lines[0]).reduce((a, w) => a + countSyllables(w), 0)}{" "}
            syl)
          </p>
        )}
      </div>
    </div>
  );
}
