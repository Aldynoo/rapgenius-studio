"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  LOCAL_PRO_DEMO_KEY,
  PRO_FEATURE_COPY,
  type FeatureId,
} from "@/lib/billing/plans";
import { useEntitlements } from "@/lib/billing/entitlements";
import { useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";

export function UpgradeModal({
  feature,
  open,
  onClose,
}: {
  feature?: FeatureId;
  open: boolean;
  onClose: () => void;
}) {
  const activatePro = useEntitlements((s) => s.activatePro);
  const plan = useEntitlements((s) => s.plan);
  const [key, setKey] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const copy = feature ? PRO_FEATURE_COPY[feature] : null;

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-3 sm:items-center">
      <div className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--bg-panel)] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--amber)]">
              RapGenius Pro
            </div>
            <h2 className="panel-title mt-1 text-xl">
              {copy?.title || "Unlock Pro"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-hover)]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-2 text-sm text-[var(--ink-muted)]">
          {copy?.body ||
            "Multitrack, real comps, flow heatmap, vocal FX, and project backup — all stay on your device."}
        </p>
        <p className="mt-2 text-xs text-[var(--ink-muted)]">
          Current plan: <strong className="text-[var(--ink)]">{plan}</strong>.
          No cloud upload of your music. Enter a license key to activate Pro
          locally.
        </p>
        <div className="mt-4 space-y-2">
          <Input
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="RG-PRO-…"
            className="bg-[var(--bg-deep)] font-mono text-sm"
          />
          {msg && (
            <p className="text-xs text-[var(--amber)]" role="status">
              {msg}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              className="bg-[var(--amber)] text-[var(--primary-foreground)]"
              onClick={() => {
                const r = activatePro(key);
                if (r.ok) {
                  setMsg("Pro activated on this device.");
                  onClose();
                } else setMsg(r.error || "Could not activate");
              }}
            >
              Activate Pro
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                const r = activatePro(LOCAL_PRO_DEMO_KEY);
                if (r.ok) {
                  setMsg("Local Pro unlock applied.");
                  onClose();
                }
              }}
            >
              Local unlock
            </Button>
            <Button variant="ghost" asChild>
              <Link href="/pricing">View pricing</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProGate({
  feature,
  children,
  fallback,
}: {
  feature: FeatureId;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const can = useEntitlements((s) => s.canUse(feature));
  const [open, setOpen] = useState(false);
  if (can) return <>{children}</>;
  return (
    <>
      {fallback || (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-lg border border-dashed border-[var(--amber)]/40 bg-[var(--amber-soft)] px-3 py-2 text-left text-sm text-[var(--amber)]"
        >
          Pro · {PRO_FEATURE_COPY[feature]?.title || feature}
        </button>
      )}
      <UpgradeModal feature={feature} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
