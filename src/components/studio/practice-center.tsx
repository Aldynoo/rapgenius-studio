"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useActiveProject, useStudio } from "@/lib/project-store";
import { Button } from "@/components/ui/button";
import { PlannedNote } from "@/components/studio/planned";
import {
  generateFlowVariants,
  playFlowGuide,
} from "@/lib/coach/flow-variants";
import { stopGuide } from "@/lib/coach/murmur";
import { tokenizeLine, countSyllables } from "@/lib/syllables";
import { Headphones, Square, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

const DRILLS = [
  {
    id: "bpm",
    title: "BPM trainer",
    color: "#f0a202",
    body: "Stay locked to the flashing beats. Miss the pocket and restart the 16-bar run.",
  },
  {
    id: "double",
    title: "Double-time",
    color: "#ff5c5c",
    body: "Pack the drill line into beats 1–2, rest 3–4. Hear the murmur, then match it.",
  },
  {
    id: "triplet",
    title: "Triplets",
    color: "#3dbbff",
    body: "Feel 1-trip-let each beat. Murmur the triplet arrangement, then freestyle on it.",
  },
  {
    id: "switch",
    title: "Flow switching",
    color: "#3dd68c",
    body: "Bars cycle: straight → laid-back → aggressive → double-time. Follow the color strip.",
  },
  {
    id: "freestyle",
    title: "Freestyle prompt",
    color: "#e6c35c",
    body: "60-second prompt. Use the metronome; record in Recording Studio when ready.",
  },
  {
    id: "breath",
    title: "Breath under fire",
    color: "#9adfff",
    body: "Dense line on one breath after the FULL cue. Tap “survived” or “gasped”.",
  },
];

const PROMPTS = [
  "Late night studio, rent due Friday, one verse of resolve.",
  "City bus window — describe three strangers without naming them.",
  "Argue with your past self for 8 bars, then forgive in 2.",
  "Object on your desk becomes a metaphor for ambition.",
  "Write the apology you never sent — keep every line on beat.",
];

const DRILL_LINE =
  "I been grinding through the silence trying to find a better way";

export function PracticeCenterView() {
  const bpm = useStudio((s) => s.beatAnalysis?.bpm) || 90;
  const project = useActiveProject();
  const setSection = useStudio((s) => s.setSection);
  const [drill, setDrill] = useState(DRILLS[0].id);
  const [prompt, setPrompt] = useState(PROMPTS[0]);
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState(1);
  const [barCount, setBarCount] = useState(0);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [switchPhase, setSwitchPhase] = useState(0);
  const [auditioning, setAuditioning] = useState(false);
  const [liveWord, setLiveWord] = useState<number | null>(null);
  const [breathResult, setBreathResult] = useState<string | null>(null);
  const timer = useRef<number | null>(null);
  const barTick = useRef(0);

  const lyricLine =
    (project?.lyrics || "")
      .split("\n")
      .map((l) => l.trim())
      .find(Boolean) || DRILL_LINE;

  const active = DRILLS.find((d) => d.id === drill)!;
  const variants = useMemo(
    () => generateFlowVariants(lyricLine),
    [lyricLine],
  );

  const guideVariant = useMemo(() => {
    if (drill === "double") return variants.find((v) => v.id === "doubletime");
    if (drill === "triplet") return variants.find((v) => v.id === "triplet");
    if (drill === "switch") {
      const ids = ["original", "laidback", "aggressive", "doubletime"] as const;
      return variants.find((v) => v.id === ids[switchPhase % 4]);
    }
    return variants[0];
  }, [drill, variants, switchPhase]);

  useEffect(() => {
    if (!running) {
      if (timer.current) window.clearInterval(timer.current);
      return;
    }
    const ms = (60 / bpm) * 1000;
    barTick.current = 0;
    timer.current = window.setInterval(() => {
      setBeat((b) => {
        const next = (b % 4) + 1;
        if (next === 1) {
          barTick.current += 1;
          setBarCount(barTick.current);
          if (drill === "switch" && barTick.current % 4 === 0) {
            setSwitchPhase((p) => p + 1);
          }
        }
        return next;
      });
    }, ms);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [running, bpm, drill]);

  const hearGuide = async () => {
    if (!guideVariant) return;
    stopGuide();
    setAuditioning(true);
    try {
      await playFlowGuide(guideVariant, bpm, {
        onEvent: (ev) => {
          if (ev.kind === "word") setLiveWord(ev.wordIndex ?? null);
          if (ev.kind === "done") setLiveWord(null);
        },
      });
    } finally {
      setAuditioning(false);
      setLiveWord(null);
    }
  };

  const syl = tokenizeLine(lyricLine).reduce(
    (a, w) => a + countSyllables(w),
    0,
  );
  const accuracy =
    hits + misses === 0 ? null : Math.round((hits / (hits + misses)) * 100);

  const phaseLabel =
    ["Straight", "Laid-back", "Aggressive", "Double-time"][switchPhase % 4];

  return (
    <div className="space-y-5">
      <header>
        <h1 className="panel-title text-2xl">Practice Center</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          High-feedback drills at {bpm} BPM — murmur guides, live beat pulse,
          and tap scoring so you feel the pocket.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {DRILLS.map((d) => (
          <Button
            key={d.id}
            size="sm"
            variant={drill === d.id ? "default" : "outline"}
            style={
              drill === d.id
                ? { background: d.color, color: "#140f05" }
                : undefined
            }
            onClick={() => {
              setDrill(d.id);
              setHits(0);
              setMisses(0);
              setBarCount(0);
              setBreathResult(null);
            }}
          >
            {d.title}
          </Button>
        ))}
      </div>

      <div
        className="panel p-5"
        style={{ boxShadow: `inset 3px 0 0 ${active.color}` }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="panel-title text-lg" style={{ color: active.color }}>
              {active.title}
            </div>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--ink-muted)]">
              {drill === "freestyle" ? prompt : active.body}
            </p>
          </div>
          <div className="rounded-lg bg-[var(--bg-deep)] px-3 py-2 text-center">
            <div className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
              Session score
            </div>
            <div className="text-2xl font-semibold" style={{ color: active.color }}>
              {accuracy == null ? "—" : `${accuracy}%`}
            </div>
            <div className="text-[10px] text-[var(--ink-muted)]">
              {hits} hit · {misses} miss · {barCount} bars
            </div>
          </div>
        </div>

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

        {drill === "switch" && (
          <div className="mt-4 flex flex-wrap gap-2">
            {["Straight", "Laid-back", "Aggressive", "Double-time"].map(
              (label, i) => (
                <div
                  key={label}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-semibold",
                    switchPhase % 4 === i
                      ? "text-[var(--primary-foreground)]"
                      : "bg-[var(--bg-elevated)] text-[var(--ink-muted)]",
                  )}
                  style={
                    switchPhase % 4 === i
                      ? { background: active.color }
                      : undefined
                  }
                >
                  {label}
                </div>
              ),
            )}
            <span className="text-xs text-[var(--ink-muted)] self-center">
              Now: {phaseLabel}
            </span>
          </div>
        )}

        {/* Drill line + live murmur highlight */}
        <div className="mt-5 rounded-lg bg-[var(--bg-deep)] p-4">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Drill line · {syl} syllables
          </div>
          <p className="mt-2 text-base leading-relaxed">
            {(guideVariant?.placement || tokenizeLine(lyricLine).map((w) => ({
              word: w,
              emphasis: false,
            }))).map((p, i) => (
              <span
                key={i}
                className={cn(
                  "mr-1.5 inline-block rounded px-1",
                  liveWord === i && "text-[var(--primary-foreground)]",
                  "emphasis" in p && p.emphasis && liveWord !== i && "font-bold",
                )}
                style={
                  liveWord === i
                    ? { background: active.color }
                    : "emphasis" in p && p.emphasis
                      ? { color: active.color }
                      : undefined
                }
              >
                {p.word}
              </span>
            ))}
          </p>
          {guideVariant && (
            <div className="mt-3 grid grid-cols-4 gap-1">
              {guideVariant.grid.map((cells, i) => (
                <div
                  key={i}
                  className="min-h-[44px] rounded px-1.5 py-1 text-[11px]"
                  style={{
                    background: `${active.color}18`,
                    borderLeft: `2px solid ${active.color}`,
                    outline:
                      running && beat === i + 1
                        ? `1px solid ${active.color}`
                        : undefined,
                  }}
                >
                  <div className="font-mono text-[9px] text-[var(--ink-muted)]">
                    {i + 1}
                  </div>
                  {cells.join(" ") || "—"}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <div className="flex gap-2">
            {[1, 2, 3, 4].map((b) => (
              <div
                key={b}
                className={
                  running && beat === b
                    ? "flex h-14 w-14 items-center justify-center rounded-lg font-mono text-xl beat-on"
                    : "flex h-14 w-14 items-center justify-center rounded-lg bg-[var(--bg-elevated)] font-mono text-xl text-[var(--ink-muted)]"
                }
                style={
                  running && beat === b
                    ? {
                        background: `${active.color}33`,
                        color: active.color,
                      }
                    : undefined
                }
              >
                {b}
              </div>
            ))}
          </div>
          <Button
            onClick={() => {
              setRunning((v) => !v);
              if (!running) {
                setBarCount(0);
                barTick.current = 0;
              }
            }}
            style={{ background: active.color, color: "#140f05" }}
          >
            <Zap className="mr-1 h-4 w-4" />
            {running ? "Stop metronome" : "Start metronome"}
          </Button>
          <Button
            variant="outline"
            disabled={auditioning || !guideVariant}
            onClick={() => void hearGuide()}
          >
            <Headphones className="mr-1 h-4 w-4" />
            {auditioning ? "Murmuring…" : "Hear how to flow it"}
          </Button>
          {auditioning && (
            <Button size="sm" variant="ghost" onClick={() => stopGuide()}>
              <Square className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setHits((h) => h + 1)}
          >
            I stayed on beat
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setMisses((m) => m + 1)}
          >
            I rushed / dragged
          </Button>
          {drill === "breath" && (
            <>
              <Button
                size="sm"
                style={{ background: "#3dd68c", color: "#0b0d10" }}
                onClick={() => {
                  setBreathResult("survived");
                  setHits((h) => h + 1);
                }}
              >
                Survived on one breath
              </Button>
              <Button
                size="sm"
                style={{ background: "#ff5c5c", color: "#fff" }}
                onClick={() => {
                  setBreathResult("gasped");
                  setMisses((m) => m + 1);
                }}
              >
                Gasped mid-line
              </Button>
            </>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setSection("record")}
          >
            Record this drill →
          </Button>
        </div>
        {breathResult && (
          <p className="mt-2 text-xs text-[var(--ink-muted)]">
            Last breath check:{" "}
            <span
              style={{
                color: breathResult === "survived" ? "#3dd68c" : "#ff5c5c",
              }}
            >
              {breathResult}
            </span>
          </p>
        )}
      </div>

      <PlannedNote>
        Auto difficulty from take alignment is planned. Self-tap scoring here is
        intentional practice feedback — not a fake talent score.
      </PlannedNote>
    </div>
  );
}
