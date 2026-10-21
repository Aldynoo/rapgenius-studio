import { cleanWord, countSyllables, tokenizeLine } from "./syllables";
import type { BeatSlot, SubdivName, SubdivSlot } from "./types";

/** Plain English timing labels (no music-notation shorthand). */
export function subdivisionLabel(syllables: number): string {
  if (syllables <= 0) return "rest";
  if (syllables === 1) return "1";
  if (syllables === 2) return "1 and";
  if (syllables === 3) return "1 and a";
  if (syllables === 4) return "1 e and a";
  return `1 e and a (+${syllables - 4})`;
}

export function slotsForSyllables(syllables: number): SubdivSlot[] {
  const names: SubdivName[] = ["1", "e", "&", "a"];
  if (syllables <= 0) {
    return names.map((name) => ({ name, filled: false }));
  }
  if (syllables === 1) {
    return [
      { name: "1", filled: true },
      { name: "e", filled: false },
      { name: "&", filled: false },
      { name: "a", filled: false },
    ];
  }
  if (syllables === 2) {
    return [
      { name: "1", filled: true },
      { name: "e", filled: false },
      { name: "&", filled: true },
      { name: "a", filled: false },
    ];
  }
  if (syllables === 3) {
    return [
      { name: "1", filled: true },
      { name: "e", filled: false },
      { name: "&", filled: true },
      { name: "a", filled: true },
    ];
  }
  return names.map((name) => ({ name, filled: true }));
}

function breathFromSlots(
  slots: SubdivSlot[],
  fullBeat: boolean,
): {
  hasBreathRoom: boolean;
  breathLabel?: string;
  openSlots: SubdivName[];
} {
  const openSlots = slots.filter((s) => !s.filled).map((s) => s.name);
  if (openSlots.length === 0) {
    return { hasBreathRoom: false, openSlots: [] };
  }
  if (fullBeat || openSlots.length === 4) {
    return {
      hasBreathRoom: true,
      breathLabel: "breath (full beat)",
      openSlots,
    };
  }
  const fraction =
    openSlots.length === 1
      ? "1/4 beat"
      : openSlots.length === 2
        ? "1/2 beat"
        : "3/4 beat";
  const openEnglish = openSlots
    .map((s) => (s === "&" ? "and" : s))
    .join(", ");
  return {
    hasBreathRoom: true,
    breathLabel: `breath (${fraction}: ${openEnglish})`,
    openSlots,
  };
}

type WordPiece = { word: string; syllables: number };

/**
 * Pack words left-to-right across 4 beats for a clearer “where words sit” map.
 * Target even syllable load; first word in a beat is the strong (downbeat) word.
 */
export function distributeToBeats(line: string): {
  beats: [BeatSlot, BeatSlot, BeatSlot, BeatSlot];
  totalSyllables: number;
  trailingBreathBeats: number;
  strongWords: string[];
} {
  const tokens = tokenizeLine(line);
  const pieces: WordPiece[] = tokens.map((word) => ({
    word,
    syllables: countSyllables(word),
  }));
  const totalSyllables = pieces.reduce((s, p) => s + p.syllables, 0);
  const buckets: WordPiece[][] = [[], [], [], []];

  if (totalSyllables === 0) {
    const empty = makeBeat([], true);
    return {
      beats: [empty, empty, empty, empty],
      totalSyllables: 0,
      trailingBreathBeats: 4,
      strongWords: [],
    };
  }

  const ideal = Math.max(1, totalSyllables / 4);
  let beatIndex = 0;
  let beatLoad = 0;

  for (const piece of pieces) {
    if (
      beatIndex < 3 &&
      beatLoad > 0 &&
      beatLoad >= ideal - 0.2 &&
      beatLoad + piece.syllables > ideal + 0.55
    ) {
      beatIndex += 1;
      beatLoad = 0;
    }
    buckets[beatIndex].push(piece);
    beatLoad += piece.syllables;
  }

  const beats = buckets.map((bucket) => {
    const syllables = bucket.reduce((s, p) => s + p.syllables, 0);
    return makeBeat(
      bucket.map((p) => p.word),
      syllables === 0,
      syllables,
    );
  }) as [BeatSlot, BeatSlot, BeatSlot, BeatSlot];

  let trailing = 0;
  for (let i = 3; i >= 0; i--) {
    if (beats[i].isBreath) trailing += 1;
    else break;
  }
  if (trailing > 0) {
    for (let i = 4 - trailing; i < 4; i++) {
      beats[i] = {
        ...beats[i],
        breathLabel:
          trailing > 1
            ? `breath (${trailing} full beats)`
            : "breath (full beat)",
      };
    }
  }

  const strongWords = beats.flatMap((b) => b.strongWords);

  return { beats, totalSyllables, trailingBreathBeats: trailing, strongWords };
}

function makeBeat(
  words: string[],
  isBreath: boolean,
  syllables?: number,
): BeatSlot {
  const syl = syllables ?? words.reduce((s, w) => s + countSyllables(w), 0);
  const slots = slotsForSyllables(syl);
  const breath = breathFromSlots(slots, isBreath || syl === 0);
  const weak = new Set([
    "a",
    "an",
    "the",
    "to",
    "of",
    "in",
    "on",
    "my",
    "i",
    "i'm",
    "im",
  ]);
  const strongCandidate =
    words.find((w) => {
      const bare = cleanWord(w);
      return bare && !weak.has(bare);
    }) || words[0];
  const strongWords =
    !isBreath && strongCandidate
      ? [cleanWord(strongCandidate)].filter(Boolean)
      : [];
  return {
    label: subdivisionLabel(syl),
    words,
    syllables: syl,
    isBreath: isBreath || syl === 0,
    hasBreathRoom: breath.hasBreathRoom,
    breathLabel: breath.breathLabel,
    slots,
    openSlots: breath.openSlots,
    strongWords,
  };
}

export function flowPatternFromBeats(beats: BeatSlot[]): string {
  return beats.map((b) => b.syllables).join("-");
}
