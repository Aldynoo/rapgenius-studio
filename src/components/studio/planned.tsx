export function PlannedBadge({ label = "Planned" }: { label?: string }) {
  return <span className="planned-badge">{label}</span>;
}

export function PlannedNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-3 rounded-lg border border-dashed border-[var(--line)] bg-[var(--bg-elevated)] px-3 py-2 text-xs leading-relaxed text-[var(--ink-muted)]">
      <span className="mr-2 planned-badge">Not simulated</span>
      {children}
    </div>
  );
}
