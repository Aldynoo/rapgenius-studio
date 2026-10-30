"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { PlannedNote } from "@/components/studio/planned";
import { cn } from "@/lib/utils";
import { useStudio } from "@/lib/project-store";
import { generateFlowVariants, playFlowGuide } from "@/lib/coach/flow-variants";
import { stopGuide } from "@/lib/coach/murmur";
import { Headphones, Square } from "lucide-react";

type Lab = {
  id: string;
  artist: string;
  color: string;
  soft: string;
  focus: string;
  skills: string[];
  /** Original example lines — not copied from any song */
  examples: { label: string; line: string; note: string }[];
  drill: string;
  tip: string;
  cadence: { bar: string; feel: string; color: string }[];
};

const LABS: Lab[] = [
  {
    id: "pac",
    artist: "Tupac-inspired",
    color: "#f0a202",
    soft: "rgba(240,162,2,0.15)",
    focus: "Storytelling & emotional delivery",
    skills: [
      "Narrative arc in 8 bars",
      "Clear consonants",
      "Conversational pocket",
      "Emotional keyword emphasis",
    ],
    examples: [
      {
        label: "Setup",
        line: "Morning light hits the kitchen like a warning I ignore",
        note: "Conversational — land “warning” with feeling, not volume.",
      },
      {
        label: "Turn",
        line: "I told my younger self to breathe before he walks out that door",
        note: "Stretch “breathe” — emotional keyword.",
      },
    ],
    drill:
      "Write 8 bars: setup → conflict → decision → consequence. Speak them first, then murmur with Flow Coach Original.",
    tip: "Train the skill — never copy protected lyrics or mimic a voice.",
    cadence: [
      { bar: "1–2", feel: "Talk-rap, open vowels", color: "#3dbbff" },
      { bar: "3–4", feel: "Emotion rises", color: "#f0a202" },
      { bar: "5–6", feel: "Story turn", color: "#e6c35c" },
      { bar: "7–8", feel: "Clear landing", color: "#3dd68c" },
    ],
  },
  {
    id: "em",
    artist: "Eminem-inspired",
    color: "#3dbbff",
    soft: "rgba(61,187,255,0.15)",
    focus: "Multisyllabic rhyme & precision",
    skills: [
      "Internal rhyme chains",
      "Rapid-fire clarity",
      "Complex syllable grids",
      "Cadence flips",
    ],
    examples: [
      {
        label: "Internal chain",
        line: "Pencil pressure, mental treasure, sentence measures I invent forever",
        note: "Hear the -easure / -ever cascade — mark internals in Lyric Studio.",
      },
      {
        label: "Precision burst",
        line: "Click clock quick talk spit thought then lock the pocket tight",
        note: "Use Double-time murmur — every consonant must stay audible.",
      },
    ],
    drill:
      "Pick 3 multisyllabic end sounds. Write 4 bars with internals. Murmur at tempo, then +10 BPM.",
    tip: "Precision first — speed only after every syllable is audible.",
    cadence: [
      { bar: "1", feel: "Straight 16ths", color: "#3dbbff" },
      { bar: "2", feel: "Internal stack", color: "#8b9cff" },
      { bar: "3", feel: "Double-time flash", color: "#ff5c5c" },
      { bar: "4", feel: "Snap back to pocket", color: "#3dd68c" },
    ],
  },
  {
    id: "big",
    artist: "Biggie-inspired",
    color: "#3dd68c",
    soft: "rgba(61,214,140,0.15)",
    focus: "Pocket control & smooth cadence",
    skills: [
      "Behind-the-beat feel",
      "Flow transitions",
      "Punchline landing",
      "Rhythmic flexibility",
    ],
    examples: [
      {
        label: "Laid-back",
        line: "Soft seat, cold drink, whole week looking like a highlight",
        note: "Audition Laid-back murmur — drag slightly after the kick.",
      },
      {
        label: "Punch",
        line: "They talk loud in the lobby — I just smile and rewrite",
        note: "Pause before “rewrite” — punchline space.",
      },
    ],
    drill:
      "Same bar: on-beat, then a 16th late. Keep the lag consistent.",
    tip: "Pocket is a choice. Mark it intentional.",
    cadence: [
      { bar: "1–2", feel: "Behind the kick", color: "#3dd68c" },
      { bar: "3", feel: "Slide into pocket", color: "#e6c35c" },
      { bar: "4", feel: "Punch + space", color: "#f0a202" },
    ],
  },
  {
    id: "nas",
    artist: "Nas-inspired",
    color: "#e6c35c",
    soft: "rgba(230,195,92,0.15)",
    focus: "Imagery & internal structure",
    skills: ["Detailed scenes", "Internal rhymes", "Dense imagery", "Clarity"],
    examples: [
      {
        label: "Scene",
        line: "Steam on the window draws a map of every block I claimed",
        note: "Specific image > abstract flex. Color the end rhyme in Lyric Studio.",
      },
      {
        label: "Internal",
        line: "Rain lane, same pain, train came late again",
        note: "Short internals — hear Aggressive murmur for clipped hits.",
      },
    ],
    drill: "Describe one room in 4 bars with ≥2 internal rhymes. No filler.",
    tip: "Specific nouns beat vague bragging.",
    cadence: [
      { bar: "1", feel: "Paint the room", color: "#e6c35c" },
      { bar: "2", feel: "Add internals", color: "#f0a202" },
      { bar: "3–4", feel: "Tighten image", color: "#3dbbff" },
    ],
  },
  {
    id: "kdot",
    artist: "Kendrick-inspired",
    color: "#ff8a5c",
    soft: "rgba(255,138,92,0.15)",
    focus: "Cadence variation & character",
    skills: [
      "Persona shifts",
      "Dynamic flow changes",
      "Rhythmic experiments",
      "Vocal expression",
    ],
    examples: [
      {
        label: "Persona A",
        line: "I keep my voice low when the truth gets heavy in the room",
        note: "Soft delivery — optional breaths, Laid-back guide.",
      },
      {
        label: "Persona B",
        line: "Then I snap the hush — every word a flare in the gloom",
        note: "Flip to Aggressive murmur mid-verse.",
      },
    ],
    drill:
      "Same 4 bars, three deliveries: calm / aggressive / whispered. Record all three.",
    tip: "Variation is the lesson — not imitation.",
    cadence: [
      { bar: "1–2", feel: "Quiet narrator", color: "#8b95a8" },
      { bar: "3", feel: "Character flip", color: "#ff8a5c" },
      { bar: "4", feel: "Dynamic peak", color: "#ff5c5c" },
    ],
  },
  {
    id: "jay",
    artist: "Jay-Z-inspired",
    color: "#c4a5ff",
    soft: "rgba(196,165,255,0.12)",
    focus: "Conversational confidence & wordplay",
    skills: [
      "Talk-rap pocket",
      "Wordplay setups",
      "Unforced punchlines",
      "Breath ease",
    ],
    examples: [
      {
        label: "Talk",
        line: "I don't raise my voice — the deal already raised the room",
        note: "Speech speed first. Then lock to Original flow murmur.",
      },
      {
        label: "Play",
        line: "They count the paper — I count the patience in the move",
        note: "Setup → payoff. Leave a micro-pause before “patience”.",
      },
    ],
    drill:
      "4 bars you'd say at normal speech speed, then lock to the grid without rushing.",
    tip: "If it doesn't work spoken, it won't work rapped.",
    cadence: [
      { bar: "1–2", feel: "Conversation", color: "#c4a5ff" },
      { bar: "3", feel: "Wordplay setup", color: "#e6c35c" },
      { bar: "4", feel: "Calm punch", color: "#3dd68c" },
    ],
  },
];

export function LegendaryLabView() {
  const [active, setActive] = useState(LABS[0].id);
  const setSection = useStudio((s) => s.setSection);
  const bpm = useStudio((s) => s.beatAnalysis?.bpm) || 90;
  const updateActive = useStudio((s) => s.updateActive);
  const createProject = useStudio((s) => s.createProject);
  const activeProjectId = useStudio((s) => s.activeProjectId);
  const [exampleIdx, setExampleIdx] = useState(0);
  const [auditioning, setAuditioning] = useState(false);
  const [liveWord, setLiveWord] = useState<number | null>(null);

  const lab = LABS.find((l) => l.id === active)!;
  const example = lab.examples[exampleIdx] || lab.examples[0];
  const variants = useMemo(
    () => generateFlowVariants(example.line),
    [example.line],
  );
  const primary = variants[0];

  const hearExample = async () => {
    if (!primary) return;
    stopGuide();
    setAuditioning(true);
    try {
      await playFlowGuide(primary, bpm, {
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

  const loadIntoLyrics = () => {
    if (!activeProjectId) createProject(`${lab.artist} drill`);
    const text = lab.examples.map((e) => e.line).join("\n");
    updateActive({ lyrics: text });
    setSection("flow");
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="panel-title text-2xl">Legendary Flow Lab</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Colorful cadence maps, original example bars, and murmured demos —
          technical skills only, no copyrighted lyrics.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {LABS.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => {
              setActive(l.id);
              setExampleIdx(0);
            }}
            className={cn(
              "rounded-md px-3 py-1.5 text-xs font-medium transition",
              active === l.id ? "text-[var(--primary-foreground)]" : "text-[var(--ink-muted)]",
            )}
            style={
              active === l.id
                ? { background: l.color }
                : { background: "var(--bg-elevated)" }
            }
          >
            {l.artist}
          </button>
        ))}
      </div>

      <div
        className="panel overflow-hidden p-5"
        style={{ boxShadow: `inset 3px 0 0 ${lab.color}` }}
      >
        <div
          className="text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: lab.color }}
        >
          Focus
        </div>
        <h2 className="panel-title mt-1 text-xl">{lab.artist}</h2>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">{lab.focus}</p>

        {/* Cadence map */}
        <div className="mt-5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Cadence map
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {lab.cadence.map((c) => (
              <div
                key={c.bar}
                className="min-w-[7rem] flex-1 rounded-lg px-3 py-2"
                style={{ background: `${c.color}22`, border: `1px solid ${c.color}55` }}
              >
                <div className="font-mono text-[11px]" style={{ color: c.color }}>
                  Bars {c.bar}
                </div>
                <div className="mt-0.5 text-xs text-[var(--ink)]">{c.feel}</div>
              </div>
            ))}
          </div>
        </div>

        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {lab.skills.map((s) => (
            <li
              key={s}
              className="rounded-md px-3 py-2 text-sm"
              style={{ background: lab.soft }}
            >
              {s}
            </li>
          ))}
        </ul>

        {/* Examples */}
        <div className="mt-5">
          <div className="flex flex-wrap gap-2">
            {lab.examples.map((ex, i) => (
              <button
                key={ex.label}
                type="button"
                onClick={() => setExampleIdx(i)}
                className={cn(
                  "rounded-md px-2 py-1 text-xs font-medium",
                  exampleIdx === i
                    ? "text-[var(--primary-foreground)]"
                    : "bg-[var(--bg-elevated)] text-[var(--ink-muted)]",
                )}
                style={
                  exampleIdx === i ? { background: lab.color } : undefined
                }
              >
                {ex.label}
              </button>
            ))}
          </div>
          <div
            className="mt-3 rounded-lg border p-4"
            style={{ borderColor: `${lab.color}66`, background: "var(--bg-deep)" }}
          >
            <p className="text-base font-medium leading-relaxed">
              {primary?.placement.map((p, i) => (
                <span
                  key={i}
                  className={cn(
                    "mr-1.5 inline-block rounded px-1",
                    liveWord === i && "text-[var(--primary-foreground)]",
                    p.emphasis && liveWord !== i && "font-bold",
                  )}
                  style={
                    liveWord === i
                      ? { background: lab.color }
                      : p.emphasis
                        ? { color: lab.color }
                        : undefined
                  }
                >
                  {p.word}
                </span>
              ))}
            </p>
            <p className="mt-2 text-xs text-[var(--ink-muted)]">{example.note}</p>
            {primary && (
              <div className="mt-3 grid grid-cols-4 gap-1">
                {primary.grid.map((cells, bi) => (
                  <div
                    key={bi}
                    className="rounded px-1.5 py-1 text-[11px]"
                    style={{
                      background: `${lab.color}18`,
                      borderLeft: `2px solid ${lab.color}`,
                    }}
                  >
                    <div className="font-mono text-[9px] text-[var(--ink-muted)]">
                      Beat {bi + 1}
                    </div>
                    {cells.join(" ") || "—"}
                  </div>
                ))}
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                size="sm"
                disabled={auditioning}
                onClick={() => void hearExample()}
                style={{ background: lab.color, color: "#140f05" }}
              >
                <Headphones className="mr-1 h-3.5 w-3.5" />
                {auditioning ? "Murmuring…" : "Hear example murmur"}
              </Button>
              {auditioning && (
                <Button size="sm" variant="outline" onClick={() => stopGuide()}>
                  <Square className="h-3.5 w-3.5" />
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={loadIntoLyrics}>
                Load examples → Flow Coach
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-5 rounded-lg border border-[var(--line)] bg-[var(--bg-deep)] p-4">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Today&apos;s drill
          </div>
          <p className="mt-2 text-sm leading-relaxed">{lab.drill}</p>
          <p className="mt-2 text-xs" style={{ color: lab.color }}>
            {lab.tip}
          </p>
        </div>
        <Button
          className="mt-4"
          style={{ background: lab.color, color: "#140f05" }}
          onClick={() => setSection("record")}
        >
          Open Recording Studio
        </Button>
      </div>

      <PlannedNote>
        Adaptive difficulty from scored takes lands with Performance History once
        word-level alignment exists.
      </PlannedNote>
    </div>
  );
}
