"use client";

export function SettingsView() {
  return (
    <div className="space-y-5">
      <header>
        <h1 className="panel-title text-2xl">Settings</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Local-first studio. No account required for this build.
        </p>
      </header>
      <div className="panel space-y-3 p-4 text-sm">
        <Row label="Theme" value="Dark studio (fixed)" />
        <Row label="Audio analysis" value="Web Audio · in-browser" />
        <Row label="Project storage" value="localStorage (lyrics + metadata)" />
        <Row label="Takes" value="Session object URLs (cleared on reload)" />
        <Row
          label="Censorship"
          value="Off — hip-hop slang counted and displayed as written"
        />
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--line)] pb-3">
      <span className="text-[var(--ink-muted)]">{label}</span>
      <span className="text-[var(--ink)]">{value}</span>
    </div>
  );
}
