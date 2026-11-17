"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  LOCAL_PRO_DEMO_KEY,
  LOCAL_PRO_LICENSE_PREFIX,
  PLAN_FEATURES,
  type FeatureId,
  type PlanId,
} from "@/lib/billing/plans";

type EntitlementState = {
  plan: PlanId;
  licenseKey: string | null;
  activatedAt: number | null;
  activatePro: (key: string) => { ok: boolean; error?: string };
  deactivatePro: () => void;
  canUse: (feature: FeatureId) => boolean;
};

function validateLicenseKey(raw: string): boolean {
  const key = raw.trim().toUpperCase();
  if (key === LOCAL_PRO_DEMO_KEY) return true;
  if (!key.startsWith(LOCAL_PRO_LICENSE_PREFIX)) return false;
  // Checksum: sum of char codes after prefix must be divisible by 7 and length >= 16
  const body = key.slice(LOCAL_PRO_LICENSE_PREFIX.length).replace(/-/g, "");
  if (body.length < 8) return false;
  let sum = 0;
  for (let i = 0; i < body.length; i++) sum += body.charCodeAt(i);
  return sum % 7 === 0;
}

export const useEntitlements = create<EntitlementState>()(
  persist(
    (set, get) => ({
      plan: "free",
      licenseKey: null,
      activatedAt: null,
      activatePro: (key) => {
        if (!validateLicenseKey(key)) {
          return {
            ok: false,
            error:
              "Invalid license key. Use a valid RG-PRO-… key (or RG-PRO-LOCAL-UNLOCK for local activation).",
          };
        }
        set({
          plan: "pro",
          licenseKey: key.trim().toUpperCase(),
          activatedAt: Date.now(),
        });
        return { ok: true };
      },
      deactivatePro: () =>
        set({ plan: "free", licenseKey: null, activatedAt: null }),
      canUse: (feature) => {
        const plan = get().plan;
        return PLAN_FEATURES[plan][feature] === true;
      },
    }),
    { name: "rapgenius-entitlements-v1" },
  ),
);

export function useCanUse(feature: FeatureId) {
  return useEntitlements((s) => s.canUse(feature));
}
