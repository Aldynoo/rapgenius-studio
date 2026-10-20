import { countSyllables, tokenizeLine } from "./syllables";
import type { BeatSlot } from "./types";

/** Subdivision labels for 1–4 syllables in a single beat */
export function subdivisionLabel(syllables: number): string {
  if (syllables <= 0) return "—";
  if (syllables === 1) return "1";
  if (syllables === 2) return "1 &";
  if (syllables === 3) return "1 & a";
  if (syllables === 4) return "1 e & a";
  // 5+: show base 16th feel plus overflow marker
  return `1 e & a (+${syllables - 4})`;
}

function breathAmount(emptyBeats: number): string {
  if (emptyBeats <= 0) return "";
  if (emptyBeats === 1) return "1 beat breath";
  if (emptyBeats === 2) return "2 beat breath";
  if (emptyBeats === 3) return "3 beat breath";
  return `${emptyBeats} beat breath`;
}

type WordPiece = { word: string; syllables: number };

/**
 * Pack words into 4 beats, keeping words whole when possible.
 * Target ≈ even syllable spread across the bar.
 */
export function distributeToBeats(line: string): {
  beats: [BeatSlot, BeatSlot, BeatSlot, BeatSlot];
  totalSyllables: number;
  trailingBreathBeats: number;
} {
  const tokens = tokenizeLine(line);
  const pieces: WordPiece[] = tokens.map((word) => ({
    word,
    syllables: countSyllables(word),
  }));
  const totalSyllables = pieces.reduce((s, p) => s + p.syllables, 0);

  const buckets: WordPiece[][] = [[], [], [], []];

  if (totalSyllables === 0) {
    const empty = makeBeat([], true, "1 beat breath");
    return {
      beats: [empty, empty, empty, empty],
      totalSyllables: 0,
      trailingBreathBeats: 4,
    };
  }

  // Ideal syllables per beat (may be fractional)
  const ideal = totalSyllables / 4;
  let beatIndex = 0;
  let beatLoad = 0;

  for (const piece of pieces) {
    // Advance to next beat if current is "full enough" and not last beat
    while (
      beatIndex < 3 &&
      beatLoad > 0 &&
      beatLoad >= ideal - 0.25 &&
      beatLoad + piece.syllables > ideal + 0.75
    ) {
      beatIndex += 1;
      beatLoad = 0;
    }

    // If a single word is huge, still place it; overflow stays in this beat
    // unless we're early and the word alone exceeds ideal significantly
    if (
      beatIndex < 3 &&
      beatLoad > 0 &&
      beatLoad + piece.syllables > Math.max(ideal * 1.6, 4) &&
      piece.syllables <= Math.ceil(ideal) + 2
    ) {
      beatIndex += 1;
      beatLoad = 0;
    }

    buckets[beatIndex].push(piece);
    beatLoad += piece.syllables;
  }

  // If later beats are empty because everything packed early, leave them as breath
  const beats = buckets.map((bucket, i) => {
    const syllables = bucket.reduce((s, p) => s + p.syllables, 0);
    const isBreath = syllables === 0;
    return makeBeat(
      bucket.map((p) => p.word),
      isBreath,
      isBreath ? "1 beat breath" : undefined,
      syllables,
    );
  }) as [BeatSlot, BeatSlot, BeatSlot, BeatSlot];

  let trailing = 0;
  for (let i = 3; i >= 0; i--) {
    if (beats[i].isBreath) trailing += 1;
    else break;
  }
  if (trailing > 0) {
    const label = breathAmount(trailing);
    for (let i = 4 - trailing; i < 4; i++) {
      beats[i] = { ...beats[i], breathLabel: label };
    }
  }

  // Mid-bar rests (gaps) also get breath labels
  for (let i = 0; i < 4; i++) {
    if (beats[i].isBreath && !beats[i].breathLabel) {
      beats[i] = { ...beats[i], breathLabel: "1 beat breath" };
    }
  }

  return { beats, totalSyllables, trailingBreathBeats: trailing };
}

function makeBeat(
  words: string[],
  isBreath: boolean,
  breathLabel?: string,
  syllables?: number,
): BeatSlot {
  const syl = syllables ?? words.reduce((s, w) => s + countSyllables(w), 0);
  return {
    label: subdivisionLabel(syl),
    words,
    syllables: syl,
    isBreath,
    breathLabel,
  };
}

/** Compact flow pattern like "2-2-2-2" or "4-3-4-0" */
export function flowPatternFromBeats(beats: BeatSlot[]): string {
  return beats.map((b) => b.syllables).join("-");
}

/** Human-readable subdivision scheme like "1 & | 1 | 1 & a | —" */
export function subdivisionScheme(beats: BeatSlot[]): string {
  return beats.map((b) => b.label).join("  |  ");
}
