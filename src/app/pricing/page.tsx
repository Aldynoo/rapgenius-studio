"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PLAN_META, LOCAL_PRO_DEMO_KEY } from "@/lib/billing/plans";
import { useEntitlements } from "@/lib/billing/entitlements";
import { useState } from "react";

export default function PricingPage() {
  const plan = useEntitlements((s) => s.plan);
  const activatePro = useEntitlements((s) => s.activatePro);
  const deactivatePro = useEntitlements((s) => s.deactivatePro);
  const [key, setKey] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  return (
    <div className="min-h-[100dvh] bg-[var(--bg-deep)] text-[var(--ink)]">
      <header className="border-b border-[var(--line)] bg-[var(--bg-panel)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link href="/" className="panel-title text-sm text-[var(--amber)]">
            RapGenius AI Studio
          </Link>
          <Link href="/app" className="text-sm text-[var(--ink-muted)]">
            Open studio
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="panel-title text-3xl sm:text-4xl">Free and Pro</h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--ink-muted)]">
          Keep writing and recording free. Pro unlocks professional workflow —
          still local-first, no cloud upload of your music in this build.
        </p>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          Active on this device:{" "}
          <strong className="text-[var(--ink)]">{plan.toUpperCase()}</strong>
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="panel p-6">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Free
            </div>
            <div className="panel-title mt-1 text-3xl">{PLAN_META.free.priceLabel}</div>
            <p className="mt-2 text-sm text-[var(--ink-muted)]">
              {PLAN_META.free.blurb}
            </p>
            <ul className="mt-4 space-y-1.5 text-sm text-[var(--ink)]">
              <li>Beat upload + BPM</li>
              <li>Lyric Studio + basic coaching</li>
              <li>Breath marks + rhyme colors</li>
              <li>Recording + take list</li>
              <li>WAV / MP3 Save as</li>
            </ul>
            <Link
              href="/app"
              className="mt-6 inline-flex rounded-lg border border-[var(--line)] px-4 py-2 text-sm"
            >
              Continue free
            </Link>
          </div>

          <div className="panel border-[var(--amber)]/40 p-6">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--amber)]">
              Pro
            </div>
            <div className="panel-title mt-1 text-3xl">
              {PLAN_META.pro.priceLabel}
            </div>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Illustrative starting price — wire paid checkout when ready.
            </p>
            <p className="mt-2 text-sm text-[var(--ink-muted)]">
              {PLAN_META.pro.blurb}
            </p>
            <ul className="mt-4 space-y-1.5 text-sm text-[var(--ink)]">
              <li>Everything in Free</li>
              <li>Multitrack vocals</li>
              <li>Real take comping</li>
              <li>Flow heatmap + advanced analysis</li>
              <li>Vocal FX presets</li>
              <li>Project backup (.rgs) + recording recovery</li>
            </ul>
            <div className="mt-5 space-y-2">
              <Input
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="License key RG-PRO-…"
                className="bg-[var(--bg-deep)] font-mono text-sm"
              />
              {msg && <p className="text-xs text-[var(--amber)]">{msg}</p>}
              <div className="flex flex-wrap gap-2">
                <Button
                  className="bg-[var(--amber)] text-[var(--primary-foreground)]"
                  onClick={() => {
                    const r = activatePro(key);
                    setMsg(r.ok ? "Pro activated." : r.error || "Failed");
                  }}
                >
                  Activate Pro
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    activatePro(LOCAL_PRO_DEMO_KEY);
                    setMsg("Local Pro unlock applied.");
                  }}
                >
                  Local unlock
                </Button>
                {plan === "pro" && (
                  <Button variant="ghost" onClick={() => deactivatePro()}>
                    Downgrade to Free
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
