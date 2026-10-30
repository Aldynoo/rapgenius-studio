"use client";

import { useMemo, useState } from "react";
import { useActiveProject, useStudio } from "@/lib/project-store";
import {
  analyzeBreathMap,
  breathLabel,
  type BreathKind,
} from "@/lib/coach/breath";
import { tokenizeLine, countSyllables } from "@/lib/syllables";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const EXERCISES = [
  {
    id: "long",
    title: "Long phrase hold",
    body: "At your session BPM, speak one 12–16 syllable line on a single breath. Rest two bars. Repeat ×4.",
  },
  {
    id: "recovery",
    title: "Recovery between bars",
    body: "Rap bar 1, full breath on the bar line, bar 2 immediately. Goal: no gasp mid-word.",
  },
  {
    id: "exhale",
    title: "Controlled exhalation",
    body: "Hiss a steady “sss” for one full bar (4 beats). Keep volume flat — builds support for dense bars.",
  },
  {
    id: "fast",
    title: "Clarity under speed",
    body: "Take your densest bar, deliver at written tempo, then at 1.25× (use Flow Coach double-time guide).",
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

  const lines = useMemo(
    () =>
      (project?.lyrics || "")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean),
    [project?.lyrics],
  );
  const map = useMemo(() => analyzeBreathMap(lines, bpm), [lines, bpm]);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="panel-title text-2xl">Breath Coach</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Breath points from syllable density vs bar length at {bpm} BPM. Blue =
          full, light blue = quick, grey = optional, red = high demand.
        </p>
      </header>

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
          return (
            <div key={row.lineIndex} className="panel p-4">
              <div className="mb-2 flex flex-wrap items-center gap-2 text-[11px] text-[var(--ink-muted)]">
                <span className="font-mono">Bar {row.lineIndex + 1}</span>
                <span>{row.syllables} syllables</span>
                <span>demand {Math.round(row.demand * 100)}%</span>
              </div>
              <p className="text-sm leading-relaxed">
                {after.has(-1) && (
                  <span
                    className={cn(
                      "mr-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold",
                      chipClass(after.get(-1)!.kind),
                    )}
                    title={after.get(-1)!.reason}
                  >
                    {breathLabel(after.get(-1)!.kind)}
                  </span>
                )}
                {words.map((w, i) => (
                  <span key={i}>
                    <span>{w} </span>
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
        {lines[0] && (
          <p className="mt-2 font-mono text-xs text-[var(--cyan)]">
            Drill line: {lines[0]} (
            {tokenizeLine(lines[0]).reduce((a, w) => a + countSyllables(w), 0)}{" "}
            syl)
          </p>
        )}
      </div>
    </div>
  );
}
