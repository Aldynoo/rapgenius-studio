"use client";

import type { AnalyzeResult } from "@/lib/types";
import { rhymeSoftStyle, rhymeStyle } from "@/lib/rhyme-colors";

type Props = {
  result: AnalyzeResult;
};

export function TeachPanels({ result }: Props) {
  const { rhymeAnalysis, flowSummary, beginnerTips } = result;
  const topPatterns = Object.entries(flowSummary.patternCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return (
    <div className="space-y-4">
      <section className="scheme-card">
        <h3 className="scheme-title">What this song’s rhyme scheme means</h3>
        <p className="mt-2 text-sm text-[var(--ink-muted)]">
          Not just letters — a named pattern you can steal for your own writing.
        </p>
        <div className="mt-4 rounded-lg bg-[var(--sheet-head)] px-4 py-3">
          <p className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--ink)]">
            {rhymeAnalysis.dominantName}{" "}
            <span className="font-mono text-base font-semibold text-[var(--accent-ink)]">
              ({rhymeAnalysis.dominantPattern})
            </span>
          </p>
          <p className="mt-1 text-sm text-[var(--ink)]">
            {rhymeAnalysis.chunks.find(
              (c) => c.name === rhymeAnalysis.dominantName,
            )?.plainEnglish ||
              "Same letters = endings that sound alike."}
          </p>
        </div>

        <div className="mt-4 space-y-2">
          {rhymeAnalysis.primer.map((line) => (
            <p key={line} className="learn-step text-sm text-[var(--ink)]">
              {line}
            </p>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {Object.entries(rhymeAnalysis.letterExamples).map(([letter, words]) => (
            <div
              key={letter}
              className="flex items-center gap-2 rounded-lg border border-[var(--ink-line)] px-2.5 py-1.5"
            >
              <span
                className="inline-flex size-6 items-center justify-center rounded text-xs font-bold"
                style={rhymeStyle(letter)}
              >
                {letter}
              </span>
              <span className="text-xs text-[var(--ink)]">
                {words.slice(0, 4).join(" · ")}
              </span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="scheme-card">
          <h3 className="scheme-title">4-bar rhyme map (explained)</h3>
          <ul className="mt-3 space-y-3">
            {rhymeAnalysis.chunks.slice(0, 6).map((chunk) => (
              <li
                key={`${chunk.startBar}-${chunk.pattern}`}
                className="rounded-lg border border-[var(--ink-line)] p-3"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-[var(--ink)]">
                    Bars {chunk.startBar}–{chunk.endBar}: {chunk.name}
                  </p>
                  <p className="font-mono text-sm font-bold tracking-widest">
                    {chunk.letters.map((letter, i) => (
                      <span
                        key={`${letter}-${i}`}
                        className="mr-1 inline-block rounded px-1"
                        style={rhymeSoftStyle(letter)}
                      >
                        {letter}
                      </span>
                    ))}
                  </p>
                </div>
                <p className="mt-1 text-sm text-[var(--ink)]">
                  {chunk.plainEnglish}
                </p>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  Endings:{" "}
                  {chunk.endWords.map((w, i) => (
                    <span key={`${w}-${i}`}>
                      {i > 0 ? " / " : ""}
                      <span
                        className="rounded px-1 font-medium"
                        style={rhymeSoftStyle(chunk.letters[i])}
                      >
                        {w.replace(/[^\w']/g, "") || "—"}
                      </span>
                    </span>
                  ))}
                </p>
                <p className="mt-2 text-xs font-medium text-[var(--accent-ink)]">
                  Try it: {chunk.writeTip}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="scheme-card">
          <h3 className="scheme-title">How to invent other schemes</h3>
          <ul className="mt-3 space-y-3">
            {rhymeAnalysis.howToBuild.map((item) => (
              <li key={item.pattern} className="learn-step">
                <p className="text-sm font-semibold text-[var(--ink)]">
                  {item.name}{" "}
                  <span className="font-mono text-[var(--accent-ink)]">
                    {item.pattern}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  {item.example}
                </p>
                <p className="mt-1 text-xs text-[var(--ink)]">{item.tip}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="scheme-card">
          <h3 className="scheme-title">Flow pocket (how the syllables sit)</h3>
          <p className="mt-2 text-sm text-[var(--ink)]">
            Dominant pattern{" "}
            <span className="font-mono font-bold">
              {flowSummary.dominantPattern}
            </span>{" "}
            — {flowSummary.dominantFeel}
          </p>
          <dl className="mt-3 space-y-1 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ink-muted)]">Avg syllables / bar</dt>
              <dd className="font-mono font-medium">
                {flowSummary.avgSyllablesPerBar}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ink-muted)]">Density</dt>
              <dd className="font-medium capitalize">{flowSummary.density}</dd>
            </div>
          </dl>
          {topPatterns.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {topPatterns.map(([pattern, count]) => (
                <li
                  key={pattern}
                  className="rounded-md bg-[var(--sheet-head)] px-2 py-1 font-mono text-[11px] text-[var(--ink)]"
                >
                  {pattern} ×{count}
                </li>
              ))}
            </ul>
          )}
          <ul className="mt-4 space-y-2">
            {flowSummary.writeDrills.map((drill) => (
              <li key={drill} className="text-sm text-[var(--ink)]">
                <span className="font-semibold text-[var(--accent-ink)]">
                  Drill:{" "}
                </span>
                {drill}
              </li>
            ))}
          </ul>
        </section>

        <section className="scheme-card">
          <h3 className="scheme-title">Quick coaching</h3>
          <ul className="mt-3 space-y-2 text-sm text-[var(--ink)]">
            {beginnerTips.slice(0, 7).map((tip) => (
              <li key={tip} className="flex gap-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--breath-deep)]" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

/** Always-visible primer before/without analysis */
export function LearnPrimer() {
  return (
    <section className="scheme-card">
      <h3 className="scheme-title">Crash course (2 minutes)</h3>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <div className="learn-step">
          <p className="text-sm font-semibold text-[var(--ink)]">1. The bar</p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Music counts <strong>1 · 2 · 3 · 4</strong>. One lyric line ≈ one bar.
            We split your words across those four beats.
          </p>
        </div>
        <div className="learn-step">
          <p className="text-sm font-semibold text-[var(--ink)]">
            2. Inside a beat
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            <code>1</code> one syllable · <code>1 &</code> two ·{" "}
            <code>1 & a</code> three · <code>1 e & a</code> four. Empty chips =
            breath.
          </p>
        </div>
        <div className="learn-step">
          <p className="text-sm font-semibold text-[var(--ink)]">
            3. Rhyme letters
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            First ending = <strong>A</strong>. New sound = <strong>B</strong>.
            Same color/letter = they rhyme. Patterns like AABB are couplets.
          </p>
        </div>
      </div>
    </section>
  );
}
