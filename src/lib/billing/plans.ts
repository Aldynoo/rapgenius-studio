/** Free vs Pro feature matrix — local entitlements, no cloud required. */

export type PlanId = "free" | "pro";

export type FeatureId =
  | "basicRecording"
  | "beatAnalysis"
  | "lyricStudio"
  | "basicCoaching"
  | "basicExport"
  | "multitrack"
  | "takeComping"
  | "advancedFlow"
  | "vocalEffects"
  | "projectBackup"
  | "recordingRecovery"
  | "punchIn"
  | "customPresets";

export const PLAN_FEATURES: Record<PlanId, Record<FeatureId, boolean>> = {
  free: {
    basicRecording: true,
    beatAnalysis: true,
    lyricStudio: true,
    basicCoaching: true,
    basicExport: true,
    multitrack: false,
    takeComping: false,
    advancedFlow: false,
    vocalEffects: false,
    projectBackup: false,
    recordingRecovery: false,
    punchIn: false,
    customPresets: false,
  },
  pro: {
    basicRecording: true,
    beatAnalysis: true,
    lyricStudio: true,
    basicCoaching: true,
    basicExport: true,
    multitrack: true,
    takeComping: true,
    advancedFlow: true,
    vocalEffects: true,
    projectBackup: true,
    recordingRecovery: true,
    punchIn: true,
    customPresets: true,
  },
};

export const PLAN_META: Record<
  PlanId,
  { name: string; priceLabel: string; blurb: string }
> = {
  free: {
    name: "Free",
    priceLabel: "$0",
    blurb: "Learn, write, record, and export locally.",
  },
  pro: {
    name: "Pro",
    priceLabel: "$9.99/mo",
    blurb:
      "Multitrack, real take comps, flow heatmap, vocal FX, project backup — all local.",
  },
};

export const PRO_FEATURE_COPY: Partial<
  Record<FeatureId, { title: string; body: string }>
> = {
  multitrack: {
    title: "Multitrack recording",
    body: "Lead, doubles, ad-libs, and backgrounds with mute/solo/volume.",
  },
  takeComping: {
    title: "Real take comping",
    body: "Build one vocal from the best bars across takes with crossfades.",
  },
  advancedFlow: {
    title: "Advanced flow analysis",
    body: "Per-beat heatmap, density variance, internal rhymes, kick/clap balance.",
  },
  vocalEffects: {
    title: "Vocal effects",
    body: "EQ, compression, space, and polish presets before export.",
  },
  projectBackup: {
    title: "Project backup (.rgs)",
    body: "Export/restore full projects including beat and takes.",
  },
  recordingRecovery: {
    title: "Recording recovery",
    body: "Autosave in-progress recordings so a crash doesn’t wipe the take.",
  },
  punchIn: {
    title: "Punch-in recording",
    body: "Drop into a track mid-timeline without redoing the whole pass.",
  },
  customPresets: {
    title: "Custom presets",
    body: "Save your own style and FX chains.",
  },
};

/** Local activation key for Pro (replace with paid key issuance later). */
export const LOCAL_PRO_LICENSE_PREFIX = "RG-PRO-";
export const LOCAL_PRO_DEMO_KEY = "RG-PRO-LOCAL-UNLOCK";
