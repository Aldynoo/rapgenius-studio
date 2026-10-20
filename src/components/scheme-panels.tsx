"use client";

import type { AnalyzeResult } from "@/lib/types";

type Props = {
  result: AnalyzeResult;
};

export function SchemePanels({ result }: Props) {
  const { rhymeScheme, flowSummary, beginnerTips } = result;
  const topPatterns = Object.entries(flowSummary.patternCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <section className="scheme-card">
        <h3 className="scheme-title">Rhyme scheme</h3>
        <p className="mt-2 font-mono text-lg font-semibold tracking-widest text-[var(--ink)]">
          {rhymeScheme || "—"}
        </p>
        <p className="mt-2 text-sm text-[var(--ink-muted)]">
          Same letter = same end sound. Read it in 4-bar chunks like a cheat
          sheet while the track plays.
        </p>
      </section>

      <section className="scheme-card">
        <h3 className="scheme-title">Flow scheme</h3>
        <p className="mt-2 font-mono text-lg font-semibold tracking-widest text-[var(--ink)]">
          {flowSummary.scheme}
        </p>
        <dl className="mt-3 space-y-1 text-sm">
          <div className="flex justify-between gap-2">
            <dt className="text-[var(--ink-muted)]">Dominant pattern</dt>
            <dd className="font-mono font-medium">{flowSummary.dominantPattern}</dd>
          </div>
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
                className="rounded-md bg-[var(--ink)]/6 px-2 py-1 font-mono text-[11px] text-[var(--ink)]"
              >
                {pattern} ×{count}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="scheme-card">
        <h3 className="scheme-title">Beginner tips</h3>
        <ul className="mt-2 space-y-2 text-sm text-[var(--ink)]">
          {beginnerTips.slice(0, 6).map((tip) => (
            <li key={tip} className="flex gap-2">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--breath)]" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
