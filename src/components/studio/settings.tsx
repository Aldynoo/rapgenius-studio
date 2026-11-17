"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useEntitlements } from "@/lib/billing/entitlements";
import { LOCAL_PRO_DEMO_KEY } from "@/lib/billing/plans";

export function SettingsView() {
  const plan = useEntitlements((s) => s.plan);
  const licenseKey = useEntitlements((s) => s.licenseKey);
  const activatePro = useEntitlements((s) => s.activatePro);
  const deactivatePro = useEntitlements((s) => s.deactivatePro);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="panel-title text-2xl">Settings</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Local-first studio. Music stays on your device. Pro is license-gated
          on this browser — no cloud sync in this build.
        </p>
      </header>

      <div className="panel space-y-3 p-4 text-sm">
        <Row label="Theme" value="Dark studio (fixed)" />
        <Row label="Audio analysis" value="Web Audio · in-browser" />
        <Row label="Project storage" value="localStorage (lyrics + metadata)" />
        <Row label="Takes" value="IndexedDB (survives refresh)" />
        <Row
          label="Plan"
          value={plan === "pro" ? `Pro (${licenseKey || "activated"})` : "Free"}
        />
        <Row
          label="Censorship"
          value="Off — hip-hop slang counted and displayed as written"
        />
      </div>

      <div className="panel space-y-3 p-4">
        <div className="panel-title text-base">Subscription</div>
        <p className="text-sm text-[var(--ink-muted)]">
          Manage Free/Pro on this device. Paid checkout can be wired later
          without uploading your music.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/pricing">Pricing & activate</Link>
          </Button>
          {plan !== "pro" ? (
            <Button
              className="bg-[var(--amber)] text-[var(--primary-foreground)]"
              onClick={() => activatePro(LOCAL_PRO_DEMO_KEY)}
            >
              Local Pro unlock
            </Button>
          ) : (
            <Button variant="ghost" onClick={() => deactivatePro()}>
              Downgrade to Free
            </Button>
          )}
        </div>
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
