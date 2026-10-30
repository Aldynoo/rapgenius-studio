"use client";

import { useStudio } from "@/lib/project-store";
import { PlannedBadge, PlannedNote } from "@/components/studio/planned";

export function PerformanceHistoryView() {
  const takes = useStudio((s) => s.takes);
  const projects = useStudio((s) => s.projects);

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-2">
        <h1 className="panel-title text-2xl">Performance History</h1>
        <PlannedBadge label="Scores planned" />
      </header>
      <p className="text-sm text-[var(--ink-muted)]">
        Personal rap evolution: timing, breath, flow variation, and delivery
        tracked over weeks. Scores appear only from measurable pipelines — never
        random “AI talent” numbers.
      </p>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          "Timing accuracy",
          "Breath control",
          "Flow variation",
          "Syllable placement",
          "Delivery dynamics",
          "Rhyme structure",
        ].map((c) => (
          <div key={c} className="panel p-4">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              {c}
            </div>
            <div className="mt-2 text-2xl font-semibold text-[var(--ink-muted)]">
              —
            </div>
            <div className="mt-1 text-xs text-[var(--ink-muted)]">
              Needs aligned vocal take
            </div>
          </div>
        ))}
      </div>

      <div className="panel p-4">
        <div className="panel-title text-base">Session activity</div>
        <ul className="mt-3 space-y-2 text-sm">
          <li className="text-[var(--ink-muted)]">
            {projects.length} saved project{projects.length === 1 ? "" : "s"}
          </li>
          <li className="text-[var(--ink-muted)]">
            {takes.length} take{takes.length === 1 ? "" : "s"} in this browser
            session
          </li>
        </ul>
      </div>

      <PlannedNote>
        Category scores unlock after word-level timestamps compare your recording
        to the beat grid. Until then this page tracks session activity only.
      </PlannedNote>
    </div>
  );
}
