"use client";

import Link from "next/link";

export function SettingsView() {
  return (
    <div className="space-y-5">
      <header>
        <h1 className="panel-title text-2xl">Settings</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Local-first studio. Save writes lyrics, the beat, and these settings
          into a folder you choose.
        </p>
      </header>

      <div className="panel space-y-3 p-4 text-sm">
        <Row label="Theme" value="Dark studio (fixed)" />
        <Row label="Audio analysis" value="Web Audio · in-browser" />
        <Row label="Project storage" value="Folder you choose, plus a working copy on this device" />
        <Row
          label="Censorship"
          value="Off — hip-hop slang counted and displayed as written"
        />
      </div>

      <div className="panel space-y-2 p-4 text-sm">
        <div className="panel-title text-base">Legal</div>
        <div className="flex flex-wrap gap-3 text-[var(--ink-muted)]">
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/copyright">Copyright</Link>
          <Link href="/licenses">Licenses</Link>
          <Link href="/refunds">Refunds</Link>
          <Link href="/cookies">Cookies</Link>
        </div>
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
