/**
 * Pack freeform lyrics into bars + beat buckets for a chosen flow / legendary era.
 */

import { countSyllables, tokenizeLine } from "@/lib/syllables";
import {
  ARTIST_LABS,
  normalizeProfile,
  type CadenceProfileId,
} from "@/lib/coach/legend-cadence";
import type { FlowVariantId } from "@/lib/coach/flow-variants";
import { generateFlowVariants } from "@/lib/coach/flow-variants";
import { scheduleLegendCadence } from "@/lib/coach/legend-cadence";

export type LyricStyleId = FlowVariantId | CadenceProfileId | "auto";

export type StyleOption = {
  id: LyricStyleId;
  group: string;
  label: string;
  blurb: string;
  /** Comfortable syllable target per bar */
  targetSyl: [number, number];
};

export const FLOW_STYLE_OPTIONS: StyleOption[] = [
  {
    id: "auto",
    group: "General",
    label: "Auto balance",
    blurb: "Even bars ~10–14 syllables — safest default.",
    targetSyl: [10, 14],
  },
  {
    id: "original",
    group: "Pocket modes",
    label: "Original / even",
    blurb: "Spread words evenly across beats 1–4.",
    targetSyl: [10, 14],
  },
  {
    id: "rhythmic",
    group: "Pocket modes",
    label: "Better rhythmic fit",
    blurb: "Front-load meaning; leave space on 4.",
    targetSyl: [9, 13],
  },
  {
    id: "aggressive",
    group: "Pocket modes",
    label: "Aggressive / punchy",
    blurb: "Shorter bars, hits on 1 & 3, room to punch.",
    targetSyl: [7, 11],
  },
  {
    id: "laidback",
    group: "Pocket modes",
    label: "Laid-back / space",
    blurb: "Fewer syllables, sit behind the kick.",
    targetSyl: [6, 10],
  },
  {
    id: "doubletime",
    group: "Pocket modes",
    label: "Double-time",
    blurb: "Dense pack — meant to fire in half a bar.",
    targetSyl: [14, 18],
  },
  {
    id: "triplet",
    group: "Pocket modes",
    label: "Triplet roll",
    blurb: "Aim for counts that feel in 3s.",
    targetSyl: [9, 15],
  },
];

export const ERA_STYLE_OPTIONS: StyleOption[] = ARTIST_LABS.flatMap((lab) =>
  lab.eras.map((era) => ({
    id: era.id as LyricStyleId,
    group: lab.artist,
    label: era.label,
    blurb: era.feel,
    targetSyl: eraTarget(era.id),
  })),
);

export const ALL_STYLE_OPTIONS: StyleOption[] = [
  ...FLOW_STYLE_OPTIONS,
  ...ERA_STYLE_OPTIONS,
];

function eraTarget(id: string): [number, number] {
  switch (normalizeProfile(id)) {
    case "em-technical":
      return [14, 18];
    case "em-raw":
      return [9, 13];
    case "pac-street":
      return [9, 13];
    case "pac-emotion":
      return [8, 12];
    case "big-pocket":
      return [7, 11];
    case "big-smooth":
      return [8, 12];
    case "nas-detail":
      return [10, 14];
    case "nas-punch":
      return [9, 13];
    case "kdot-story":
      return [9, 13];
    case "kdot-dynamic":
      return [10, 15];
    case "jay-cold":
      return [8, 12];
    case "jay-punch":
      return [7, 11];
    default:
      return [10, 14];
  }
}

export function getStyleOption(id: LyricStyleId): StyleOption {
  const normalized = normalizeProfile(String(id)) as LyricStyleId;
  return (
    ALL_STYLE_OPTIONS.find((s) => s.id === id) ||
    ALL_STYLE_OPTIONS.find((s) => s.id === normalized) ||
    FLOW_STYLE_OPTIONS[0]
  );
}

/** Flatten pasted text into words, keeping punctuation attached to tokens. */
export function flattenLyricWords(raw: string): string[] {
  const parts = raw
    .replace(/\r/g, "")
    .split(/\n+/)
    .flatMap((line) => tokenizeLine(line));
  return parts.filter(Boolean);
}

/**
 * Pack raw lyrics into one-bar-per-line text for the chosen style.
 * Breaks prefer commas / natural phrase ends when near the syllable target.
 */
export function packLyricsToBars(
  raw: string,
  styleId: LyricStyleId,
): { bars: string[]; text: string; targetSyl: [number, number] } {
  const style = getStyleOption(styleId);
  const [lo, hi] = style.targetSyl;
  const mid = (lo + hi) / 2;

  // If user already wrote line breaks and each line is already bar-sized, keep structure
  // but re-pack if many lines are way over/under target.
  const words = flattenLyricWords(raw);
  if (!words.length) return { bars: [], text: "", targetSyl: style.targetSyl };

  const bars: string[] = [];
  let bucket: string[] = [];
  let syl = 0;

  const flush = () => {
    if (!bucket.length) return;
    bars.push(bucket.join(" "));
    bucket = [];
    syl = 0;
  };

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const s = countSyllables(w);
    const nextSyl = syl + s;
    const softBreak =
      /[,;:—–-]$/.test(w) ||
      /^(and|but|so|then|when|if|cuz|cause|because)$/i.test(
        words[i + 1] || "",
      );

    if (bucket.length && nextSyl > hi) {
      flush();
    }

    bucket.push(w);
    syl += s;

    if (syl >= mid && softBreak) {
      flush();
      continue;
    }
    if (syl >= hi) {
      flush();
    }
  }
  flush();

  // Triplet: nudge last bar if awkward leftover 1–2 syl by merging back
  if (styleId === "triplet" && bars.length >= 2) {
    const last = bars[bars.length - 1];
    const lastSyl = tokenizeLine(last).reduce((n, w) => n + countSyllables(w), 0);
    if (lastSyl <= 3) {
      bars[bars.length - 2] = `${bars[bars.length - 2]} ${last}`;
      bars.pop();
    }
  }

  return { bars, text: bars.join("\n"), targetSyl: style.targetSyl };
}

export type BarBeatPlacement = {
  barIndex: number;
  text: string;
  syllables: number;
  beats: { beat: 1 | 2 | 3 | 4; words: string[] }[];
  styleId: LyricStyleId;
};

/** Place words of each bar onto beats for the active style. */
export function placeBarsOnBeats(
  bars: string[],
  styleId: LyricStyleId,
  bpm = 90,
): BarBeatPlacement[] {
  return bars.map((text, barIndex) => {
    const syllables = tokenizeLine(text).reduce(
      (n, w) => n + countSyllables(w),
      0,
    );
    const beats: BarBeatPlacement["beats"] = [
      { beat: 1, words: [] },
      { beat: 2, words: [] },
      { beat: 3, words: [] },
      { beat: 4, words: [] },
    ];

    const isEra =
      ERA_STYLE_OPTIONS.some((e) => e.id === styleId) ||
      ARTIST_LABS.some((a) => a.eras.some((e) => e.id === styleId));
    if (isEra) {
      const timed = scheduleLegendCadence(
        text,
        bpm,
        normalizeProfile(styleId as string) as CadenceProfileId,
      );
      for (const tw of timed) {
        const b =
          tw.beat ||
          ((Math.min(4, Math.floor(tw.atSec / (60 / bpm)) + 1) ||
            1) as 1 | 2 | 3 | 4);
        beats[b - 1].words.push(tw.word);
      }
    } else {
      const mode = (styleId === "auto" ? "original" : styleId) as FlowVariantId;
      const variants = generateFlowVariants(text);
      const v = variants.find((x) => x.id === mode) || variants[0];
      if (v) {
        for (const p of v.placement) {
          beats[p.beat - 1].words.push(p.word);
        }
      }
    }

    return { barIndex, text, syllables, beats, styleId };
  });
}

/** How many bars the loaded instrumental can hold. */
export function beatBarCapacity(
  durationSec: number | null | undefined,
  bpm: number | null | undefined,
  barTimesLength?: number,
): number | null {
  if (barTimesLength && barTimesLength > 0) return barTimesLength;
  if (!durationSec || !bpm || bpm <= 0) return null;
  const barSec = (60 / bpm) * 4;
  return Math.max(1, Math.floor(durationSec / barSec));
}
