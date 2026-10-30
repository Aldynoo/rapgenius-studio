"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PlannedNote } from "@/components/studio/planned";
import { cn } from "@/lib/utils";
import { useStudio } from "@/lib/project-store";

type Lab = {
  id: string;
  artist: string;
  focus: string;
  skills: string[];
  drill: string;
  tip: string;
};

const LABS: Lab[] = [
  {
    id: "pac",
    artist: "Tupac-inspired",
    focus: "Storytelling & emotional delivery",
    skills: [
      "Narrative arc in 8 bars",
      "Clear consonants",
      "Conversational pocket",
      "Emotional keyword emphasis",
    ],
    drill:
      "Write 8 bars that move: setup → conflict → decision → consequence. Speak them conversationally at 85–95 BPM before rapping.",
    tip: "Train the skill, never copy protected lyrics or mimic a voice.",
  },
  {
    id: "em",
    artist: "Eminem-inspired",
    focus: "Multisyllabic rhyme & precision",
    skills: [
      "Internal rhyme chains",
      "Rapid-fire clarity",
      "Complex syllable grids",
      "Cadence flips",
    ],
    drill:
      "Pick 3 multisyllabic end sounds. Write 4 bars where internals echo the end rhyme. Deliver at tempo, then +10 BPM without muddying consonants.",
    tip: "Precision first — speed only after every syllable is audible.",
  },
  {
    id: "big",
    artist: "Biggie-inspired",
    focus: "Pocket control & smooth cadence",
    skills: [
      "Behind-the-beat feel",
      "Flow transitions",
      "Punchline landing",
      "Rhythmic flexibility",
    ],
    drill:
      "Take one bar and perform it on the beat, then intentionally a 16th late. Keep consistency — intentional lag ≠ rushing.",
    tip: "Pocket is a choice. Mark it as intentional in your head.",
  },
  {
    id: "nas",
    artist: "Nas-inspired",
    focus: "Imagery & internal structure",
    skills: ["Detailed scenes", "Internal rhymes", "Dense imagery", "Clarity"],
    drill:
      "Describe one room in 4 bars with at least two internal rhymes. No filler words.",
    tip: "Specific nouns beat abstract flexing.",
  },
  {
    id: "kdot",
    artist: "Kendrick-inspired",
    focus: "Cadence variation & character",
    skills: [
      "Persona shifts",
      "Dynamic flow changes",
      "Rhythmic experiments",
      "Vocal expression",
    ],
    drill:
      "Same 4 bars, three deliveries: calm narrator, aggressive, whispered. Record all three in Recording Studio.",
    tip: "Variation is the lesson — not imitation.",
  },
  {
    id: "jay",
    artist: "Jay-Z-inspired",
    focus: "Conversational confidence & wordplay",
    skills: [
      "Talk-rap pocket",
      "Wordplay setups",
      "Unforced punchlines",
      "Breath ease",
    ],
    drill:
      "Write 4 bars you’d say at normal speech speed, then lock them to the grid without speeding up.",
    tip: "If it doesn’t work spoken, it won’t work rapped.",
  },
];

export function LegendaryLabView() {
  const [active, setActive] = useState(LABS[0].id);
  const setSection = useStudio((s) => s.setSection);
  const lab = LABS.find((l) => l.id === active)!;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="panel-title text-2xl">Legendary Flow Lab</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Technical training inspired by legendary strengths — exercises only,
          never copyrighted lyrics or voice clones.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {LABS.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => setActive(l.id)}
            className={cn(
              "rounded-md px-3 py-1.5 text-xs font-medium",
              active === l.id
                ? "bg-[var(--amber)] text-[var(--primary-foreground)]"
                : "bg-[var(--bg-elevated)] text-[var(--ink-muted)] hover:text-[var(--ink)]",
            )}
          >
            {l.artist}
          </button>
        ))}
      </div>

      <div className="panel p-5">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--amber)]">
          Focus
        </div>
        <h2 className="panel-title mt-1 text-xl">{lab.artist}</h2>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">{lab.focus}</p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {lab.skills.map((s) => (
            <li
              key={s}
              className="rounded-md bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            >
              {s}
            </li>
          ))}
        </ul>
        <div className="mt-5 rounded-lg border border-[var(--line)] bg-[var(--bg-deep)] p-4">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Today&apos;s drill
          </div>
          <p className="mt-2 text-sm leading-relaxed">{lab.drill}</p>
          <p className="mt-2 text-xs text-[var(--cyan)]">{lab.tip}</p>
        </div>
        <Button
          className="mt-4 bg-[var(--amber)] text-[var(--primary-foreground)]"
          onClick={() => setSection("record")}
        >
          Open Recording Studio
        </Button>
      </div>

      <PlannedNote>
        Adaptive difficulty from your take scores lands with Performance History
        once word-level alignment exists.
      </PlannedNote>
    </div>
  );
}
