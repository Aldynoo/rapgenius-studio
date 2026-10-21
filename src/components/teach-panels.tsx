"use client";

import type { AnalyzeResult } from "@/lib/types";

type Props = {
  result: AnalyzeResult;
};

export function TeachPanels({ result }: Props) {
  const { flowSummary, rhymeAnalysis, bpm, hasSync } = result;

  return (
    <div className="space-y-4">
      <section className="scheme-card">
        <h3 className="scheme-title">Write on the beat</h3>
        <p className="mt-2 text-sm text-[var(--ink-muted)]">
          Forget letter soup. Use the player + yellow flash: when Beat 1 lights
          up, your strong word should land. Breath badges are where you inhale.
        </p>
        <ol className="mt-4 space-y-3">
          {[
            {
              t: "Count out loud",
              d: "Play the track. Say 1 e and a, 2 e and a, 3 e and a, 4 e and a with the yellow pulse until it feels automatic.",
            },
            {
              t: "Land strong words on 1",
              d: "Bold words in the grid are downbeats. Put your important words there (name, punchline, emotion).",
            },
            {
              t: "Steal air on BREATH",
              d: "Sky text marks free space — a whole beat or a little open slot. Inhale there so you never gasp mid-bar.",
            },
            {
              t: "Copy a pocket, then bend it",
              d: `This song’s main pocket is ${flowSummary.dominantPattern} (${flowSummary.dominantFeel}). Write one new bar that matches it, then one that flips Beat 4 empty.`,
            },
          ].map((step, i) => (
            <li key={step.t} className="learn-step">
              <p className="text-sm font-semibold text-[var(--ink)]">
                {i + 1}. {step.t}
              </p>
              <p className="mt-0.5 text-sm text-[var(--ink-muted)]">{step.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="scheme-card">
          <h3 className="scheme-title">Flow styles you can steal</h3>
          <ul className="mt-3 space-y-3 text-sm">
            <li className="learn-step">
              <p className="font-semibold text-[var(--ink)]">Straight (2-2-2-2)</p>
              <p className="text-[var(--ink-muted)]">
                Even eighths. Calm verse energy. Easy to breathe.
              </p>
            </li>
            <li className="learn-step">
              <p className="font-semibold text-[var(--ink)]">Roll (3-3-3-3)</p>
              <p className="text-[var(--ink-muted)]">
                Triplet feel (1 and a). Great for melodic raps.
              </p>
            </li>
            <li className="learn-step">
              <p className="font-semibold text-[var(--ink)]">Bounce (4-0-4-0)</p>
              <p className="text-[var(--ink-muted)]">
                Pack Beats 1 and 3, rest on 2 and 4. Feels like a head-nod.
              </p>
            </li>
            <li className="learn-step">
              <p className="font-semibold text-[var(--ink)]">
                Rush then rest ({flowSummary.dominantPattern})
              </p>
              <p className="text-[var(--ink-muted)]">
                This track’s favorite shape — {flowSummary.dominantFeel}.
              </p>
            </li>
          </ul>
        </section>

        <section className="scheme-card">
          <h3 className="scheme-title">Practice drills (do these)</h3>
          <ul className="mt-3 space-y-2 text-sm text-[var(--ink)]">
            {flowSummary.writeDrills.map((drill) => (
              <li key={drill} className="flex gap-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--accent-hot)]" />
                <span>{drill}</span>
              </li>
            ))}
            <li className="flex gap-2">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--accent-hot)]" />
              <span>
                Mute yourself and only rap the <strong>bold</strong> words on
                time — then fill the rest back in.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--accent-hot)]" />
              <span>
                {hasSync
                  ? "Synced lyrics are on — Play and watch the yellow row ride the song."
                  : bpm
                    ? `No line-sync for this upload — we count at ~${bpm} BPM from Play. Tap with the drums and nudge by restarting on the downbeat.`
                    : "Set the groove with Play; if the pulse drifts, restart on a clear downbeat."}
              </span>
            </li>
          </ul>
        </section>
      </div>

      <section className="scheme-card">
        <h3 className="scheme-title">Rhymes (keep it simple)</h3>
        <p className="mt-2 text-sm text-[var(--ink)]">
          {rhymeAnalysis.plainEnglish} In the lyrics view,{" "}
          <strong>same highlight color = they rhyme</strong>. You don’t need the
          letters — just match colors when you write.
        </p>
        {rhymeAnalysis.families.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {rhymeAnalysis.families.map((f) => (
              <p
                key={f.letter}
                className="rounded-lg border border-[var(--ink-line)] px-3 py-1.5 text-xs text-[var(--ink)]"
              >
                {f.words.slice(0, 5).join(" · ")}
              </p>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function LearnPrimer() {
  return (
    <section className="scheme-card">
      <h3 className="scheme-title">How this app teaches you</h3>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <div className="learn-step">
          <p className="text-sm font-semibold text-[var(--ink)]">1. Hear</p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Play the YouTube track. Yellow flashes show Beat 1–4 and the little
            1 e and a pieces inside each beat.
          </p>
        </div>
        <div className="learn-step">
          <p className="text-sm font-semibold text-[var(--ink)]">2. See</p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Words sit in the grid. Bold = strong hit. Sky BREATH = inhale.
            Colors = rhymes inside the lyrics.
          </p>
        </div>
        <div className="learn-step">
          <p className="text-sm font-semibold text-[var(--ink)]">3. Write</p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Open “Write on beat” and run the drills — copy a pocket, then bend
            it into bounce, roll, or space.
          </p>
        </div>
      </div>
    </section>
  );
}
