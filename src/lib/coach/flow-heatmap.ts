/**
 * Per-beat flow density heatmap + advanced multi-bar flow stats (local).
 */

import { tokenizeLine, countSyllables } from "@/lib/syllables";
import { assignWordsToBeats, ARTIST_LABS, normalizeProfile } from "@/lib/coach/legend-cadence";
import {
  placeBarsOnBeats,
  getStyleOption,
  type LyricStyleId,
} from "@/lib/coach/lyric-layout";
import { wordRhymeKey } from "@/lib/rhyme-words";

export type HeatLabel = "empty" | "ok" | "crowded" | "peak";

export type FlowHeatCell = {
  beat: 1 | 2 | 3 | 4;
  syllables: number;
  density: number;
  label: HeatLabel;
};

function beatWeightsForStyle(styleId: string): [number, number, number, number] {
  const id = normalizeProfile(styleId);
  const era = ARTIST_LABS.flatMap((a) => a.eras).find((e) => e.id === id);
  if (era) return era.beatWeights;

  switch (styleId) {
    case "aggressive":
      return [1.5, 0.8, 1.5, 0.8];
    case "laidback":
      return [1.0, 1.2, 1.0, 1.2];
    case "rhythmic":
      return [1.3, 1.0, 1.2, 0.7];
    case "doubletime":
      return [1.2, 1.2, 1.2, 1.2];
    case "triplet":
      return [1.2, 1.1, 1.2, 0.9];
    case "auto":
    case "original":
    default:
      return [1.1, 1.1, 1.1, 1.1];
  }
}

function labelForDensity(density: number, syllables: number): HeatLabel {
  if (syllables <= 0 || density < 0.15) return "empty";
  if (density >= 1.35) return "peak";
  if (density >= 1.05) return "crowded";
  return "ok";
}

/**
 * Build a 4-beat heatmap for one bar of lyrics under a style + bpm.
 * Density is syllables on beat / expected share of the bar's syllables.
 */
export function buildFlowHeatmap(
  line: string,
  styleId: string,
  bpm: number,
): FlowHeatCell[] {
  void bpm; // placement itself is style-driven; bpm reserved for UI timing
  const words = tokenizeLine(line);
  const cells: FlowHeatCell[] = [
    { beat: 1, syllables: 0, density: 0, label: "empty" },
    { beat: 2, syllables: 0, density: 0, label: "empty" },
    { beat: 3, syllables: 0, density: 0, label: "empty" },
    { beat: 4, syllables: 0, density: 0, label: "empty" },
  ];
  if (!words.length) return cells;

  // Prefer placeBarsOnBeats when we have a known lyric style
  const style = getStyleOption(styleId as LyricStyleId);
  const placed = placeBarsOnBeats([line], style.id, bpm || 90);
  const bar = placed[0];

  if (bar) {
    for (const b of bar.beats) {
      const syl = b.words.reduce((n, w) => n + countSyllables(w), 0);
      cells[b.beat - 1].syllables = syl;
    }
  } else {
    const weights = beatWeightsForStyle(styleId);
    const assign = assignWordsToBeats(words.length, weights);
    words.forEach((w, i) => {
      const beat = assign[i] || 1;
      cells[beat - 1].syllables += countSyllables(w);
    });
  }

  const total = cells.reduce((n, c) => n + c.syllables, 0) || 1;
  const weights = beatWeightsForStyle(styleId);
  const weightSum = weights.reduce((a, b) => a + b, 0) || 1;

  for (let i = 0; i < 4; i++) {
    const expectedShare = weights[i] / weightSum;
    const actualShare = cells[i].syllables / total;
    const density =
      expectedShare > 0 ? actualShare / expectedShare : actualShare;
    cells[i].density = Math.round(density * 1000) / 1000;
    cells[i].label = labelForDensity(cells[i].density, cells[i].syllables);
  }

  return cells;
}

export type AdvancedFlowAnalysis = {
  syllablesPerBeat: [number, number, number, number];
  /** Mean syllables landing on each beat across bars */
  syllablesPerBeatAverages: [number, number, number, number];
  densityVariance: number;
  internalRhymeHits: number;
  /** Kick (1+3) vs clap (2+4) syllable balance; 0.5 = even */
  kickClapBalance: number;
  barsAnalyzed: number;
  heatmaps: FlowHeatCell[][];
};

function countInternalRhymes(line: string): number {
  const words = tokenizeLine(line);
  if (words.length < 2) return 0;
  const keys = words.map((w) => wordRhymeKey(w)).filter(Boolean);
  const seen = new Map<string, number>();
  let hits = 0;
  for (const k of keys) {
    const n = (seen.get(k) || 0) + 1;
    seen.set(k, n);
    if (n === 2) hits += 1;
    else if (n > 2) hits += 1;
  }
  return hits;
}

export function analyzeAdvancedFlow(
  bars: string[],
  styleId: string,
  bpm: number,
): AdvancedFlowAnalysis {
  const lines = bars.map((b) => b.trim()).filter(Boolean);
  const heatmaps = lines.map((line) => buildFlowHeatmap(line, styleId, bpm));

  const sums: [number, number, number, number] = [0, 0, 0, 0];
  const densitySamples: number[] = [];
  let internalRhymeHits = 0;

  for (let i = 0; i < heatmaps.length; i++) {
    const hm = heatmaps[i];
    for (let b = 0; b < 4; b++) {
      sums[b] += hm[b].syllables;
      densitySamples.push(hm[b].density);
    }
    internalRhymeHits += countInternalRhymes(lines[i]);
  }

  const n = Math.max(1, heatmaps.length);
  const syllablesPerBeatAverages: [number, number, number, number] = [
    sums[0] / n,
    sums[1] / n,
    sums[2] / n,
    sums[3] / n,
  ];

  const mean =
    densitySamples.reduce((a, b) => a + b, 0) /
    Math.max(1, densitySamples.length);
  const densityVariance =
    densitySamples.reduce((a, d) => a + (d - mean) ** 2, 0) /
    Math.max(1, densitySamples.length);

  const kick = sums[0] + sums[2];
  const clap = sums[1] + sums[3];
  const total = kick + clap;
  const kickClapBalance = total > 0 ? kick / total : 0.5;

  return {
    syllablesPerBeat: sums,
    syllablesPerBeatAverages,
    densityVariance: Math.round(densityVariance * 10000) / 10000,
    internalRhymeHits,
    kickClapBalance: Math.round(kickClapBalance * 1000) / 1000,
    barsAnalyzed: lines.length,
    heatmaps,
  };
}
