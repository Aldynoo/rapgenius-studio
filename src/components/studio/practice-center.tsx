"use client";

import { useEffect, useRef, useState } from "react";
import { useStudio } from "@/lib/project-store";
import { Button } from "@/components/ui/button";
import { PlannedNote } from "@/components/studio/planned";

const DRILLS = [
  {
    id: "bpm",
    title: "BPM trainer",
    body: "Tap or speak “one” on every downbeat for 16 bars. Misses = restart.",
  },
  {
    id: "double",
    title: "Double-time",
    body: "Take a 8-syllable bar; fit it into beats 1–2 only, rest 3–4.",
  },
  {
    id: "triplet",
    title: "Triplets",
    body: "Count 1-trip-let each beat for 8 bars, then put 3 syllables per beat on a nonsense line.",
  },
  {
    id: "switch",
    title: "Flow switching",
    body: "Bars 1–4 straight; 5–8 laid-back; 9–12 double-time. Use Flow Coach guides.",
  },
  {
    id: "freestyle",
    title: "Freestyle prompt",
    body: "",
  },
];

const PROMPTS = [
  "Late night studio, rent due Friday, one verse of resolve.",
  "City bus window — describe three strangers without naming them.",
  "Argue with your past self for 8 bars, then forgive in 2.",
  "Object on your desk becomes a metaphor for ambition.",
];

export function PracticeCenterView() {
  const bpm = useStudio((s) => s.beatAnalysis?.bpm) || 90;
  const [drill, setDrill] = useState(DRILLS[0].id);
  const [prompt, setPrompt] = useState(PROMPTS[0]);
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState(1);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (!running) {
      if (timer.current) window.clearInterval(timer.current);
      return;
    }
    const ms = (60 / bpm) * 1000;
    timer.current = window.setInterval(() => {
      setBeat((b) => (b % 4) + 1);
    }, ms);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [running, bpm]);

  const active = DRILLS.find((d) => d.id === drill)!;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="panel-title text-2xl">Practice Center</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Interactive drills at your session tempo ({bpm} BPM).
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {DRILLS.map((d) => (
          <Button
            key={d.id}
            size="sm"
            variant={drill === d.id ? "default" : "outline"}
            className={
              drill === d.id
                ? "bg-[var(--amber)] text-[var(--primary-foreground)]"
                : ""
            }
            onClick={() => setDrill(d.id)}
          >
            {d.title}
          </Button>
        ))}
      </div>

      <div className="panel p-5">
        <div className="panel-title text-lg">{active.title}</div>
        <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
          {drill === "freestyle"
            ? prompt
            : active.body}
        </p>
        {drill === "freestyle" && (
          <Button
            size="sm"
            variant="outline"
            className="mt-3"
            onClick={() =>
              setPrompt(PROMPTS[Math.floor(Math.random() * PROMPTS.length)])
            }
          >
            New prompt
          </Button>
        )}

        <div className="mt-6 flex items-center gap-4">
          <div className="flex gap-2">
            {[1, 2, 3, 4].map((b) => (
              <div
                key={b}
                className={
                  running && beat === b
                    ? "flex h-12 w-12 items-center justify-center rounded-lg bg-[var(--amber-soft)] font-mono text-lg text-[var(--amber)] beat-on"
                    : "flex h-12 w-12 items-center justify-center rounded-lg bg-[var(--bg-elevated)] font-mono text-lg text-[var(--ink-muted)]"
                }
              >
                {b}
              </div>
            ))}
          </div>
          <Button
            onClick={() => setRunning((v) => !v)}
            className="bg-[var(--amber)] text-[var(--primary-foreground)]"
          >
            {running ? "Stop metronome" : "Start metronome"}
          </Button>
        </div>
      </div>

      <PlannedNote>
        Difficulty auto-scaling from scored takes is tied to Performance History
        once timing analysis exists.
      </PlannedNote>
    </div>
  );
}
