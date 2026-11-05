"use client";

import { useActiveProject, useStudio } from "@/lib/project-store";
import { Button } from "@/components/ui/button";
import {
  Disc3,
  Mic2,
  Sparkles,
  Activity,
  Wind,
  ArrowRight,
} from "lucide-react";

const STEPS = [
  {
    n: "01",
    title: "Upload a beat",
    body: "MP3/WAV → real BPM, waveform, and beat grid via Web Audio.",
    section: "beat" as const,
    icon: Disc3,
  },
  {
    n: "02",
    title: "Write lyrics",
    body: "Bars, syllables, rhyme colors, punchline & emphasis tips.",
    section: "lyrics" as const,
    icon: Sparkles,
  },
  {
    n: "03",
    title: "Show Me How To Flow",
    body: "Audition Original / Aggressive / Laid-back / Double-time placements.",
    section: "flow" as const,
    icon: Activity,
  },
  {
    n: "04",
    title: "Map your breath",
    body: "Full / quick / optional / high-demand markers on every line.",
    section: "breath" as const,
    icon: Wind,
  },
  {
    n: "05",
    title: "Record takes",
    body: "Mic input, count-in, beat under vocals, take list for later comps.",
    section: "record" as const,
    icon: Mic2,
  },
];

export function DashboardView() {
  const project = useActiveProject();
  const createProject = useStudio((s) => s.createProject);
  const setSection = useStudio((s) => s.setSection);
  const beat = useStudio((s) => s.beatAnalysis);
  const setActiveProject = useStudio((s) => s.setActiveProject);
  const projects = useStudio((s) => s.projects);

  return (
    <div className="space-y-8">
      <header className="relative overflow-hidden rounded-2xl border border-[var(--line)] bg-[linear-gradient(135deg,#12151a_0%,#1a1f27_45%,#0b0d10_100%)] px-4 py-7 sm:px-8 sm:py-9 md:px-10 md:py-10">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "radial-gradient(ellipse at 20% 0%, rgba(240,162,2,0.18), transparent 50%), radial-gradient(ellipse at 90% 80%, rgba(61,187,255,0.1), transparent 40%)",
          }}
        />
        <div className="relative max-w-2xl">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--amber)] sm:text-[11px]">
            RapGenius AI Studio
          </p>
          <h1 className="panel-title mt-2 text-[1.65rem] leading-tight sm:text-3xl md:text-4xl">
            Your personal rap coach &amp; performance lab
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--ink-muted)]">
            Upload an instrumental, write bars, hear better flow arrangements,
            map breaths, record takes — grounded in real audio and lyric analysis,
            not fake AI scores.
          </p>
          <div className="mt-5 flex flex-col gap-2 sm:mt-6 sm:flex-row sm:flex-wrap">
            <Button
              onClick={() => {
                if (!project) {
                  const id = createProject("Session 1");
                  setActiveProject(id);
                }
                setSection("beat");
              }}
              className="w-full bg-[var(--amber)] text-[var(--primary-foreground)] hover:bg-[var(--amber-dim)] sm:w-auto"
            >
              Start with a beat
              <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              onClick={() => setSection("flow")}
              className="w-full border-[var(--line)] sm:w-auto"
            >
              Open Flow Coach
            </Button>
          </div>
        </div>
      </header>

      <section>
        <h2 className="panel-title text-lg">Session status</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <Stat
            label="Active project"
            value={project?.name || "None — create one"}
          />
          <Stat
            label="Beat"
            value={
              beat
                ? `${beat.fileName} · ${beat.bpm} BPM (${Math.round(beat.confidence * 100)}% conf.)`
                : "No instrumental loaded"
            }
          />
          <Stat
            label="Saved projects"
            value={String(projects.length)}
          />
        </div>
      </section>

      <section>
        <h2 className="panel-title text-lg">Workflow</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {STEPS.map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.n}
                type="button"
                onClick={() => setSection(s.section)}
                className="panel group p-4 text-left transition hover:border-[var(--amber)]/40"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                    {s.n}
                  </span>
                  <Icon className="h-4 w-4 text-[var(--amber)] opacity-80" />
                </div>
                <div className="panel-title mt-2 text-base">{s.title}</div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                  {s.body}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="panel p-4">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
        {label}
      </div>
      <div className="mt-1 truncate text-sm font-medium text-[var(--ink)]">
        {value}
      </div>
    </div>
  );
}
