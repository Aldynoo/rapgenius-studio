import { countSyllables, tokenizeLine } from "./syllables";
import type { BeatSlot, SubdivName, SubdivSlot } from "./types";

/** Subdivision labels for 1–4 syllables in a single beat */
export function subdivisionLabel(syllables: number): string {
  if (syllables <= 0) return "—";
  if (syllables === 1) return "1";
  if (syllables === 2) return "1 &";
  if (syllables === 3) return "1 & a";
  if (syllables === 4) return "1 e & a";
  return `1 e & a (+${syllables - 4})`;
}

/** Map syllable count onto the 16th-note grid inside one beat. */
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
  // 4+ = fully packed sixteenths
  return names.map((name) => ({ name, filled: true }));
}

function breathFromSlots(slots: SubdivSlot[], fullBeat: boolean): {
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
      breathLabel: "1 full beat breath",
      openSlots,
    };
  }
  const fraction =
    openSlots.length === 1
      ? "¼ beat"
      : openSlots.length === 2
        ? "½ beat"
        : "¾ beat";
  return {
    hasBreathRoom: true,
    breathLabel: `${fraction} breath (open: ${openSlots.join(" · ")})`,
    openSlots,
  };
}

function breathAmount(emptyBeats: number): string {
  if (emptyBeats <= 0) return "";
  if (emptyBeats === 1) return "1 full beat breath";
  return `${emptyBeats} full beats breath`;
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
    const empty = makeBeat([], true);
    return {
      beats: [empty, empty, empty, empty],
      totalSyllables: 0,
      trailingBreathBeats: 4,
    };
  }

  const ideal = totalSyllables / 4;
  let beatIndex = 0;
  let beatLoad = 0;

  for (const piece of pieces) {
    while (
      beatIndex < 3 &&
      beatLoad > 0 &&
      beatLoad >= ideal - 0.25 &&
      beatLoad + piece.syllables > ideal + 0.75
    ) {
      beatIndex += 1;
      beatLoad = 0;
    }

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
    const label = breathAmount(trailing);
    for (let i = 4 - trailing; i < 4; i++) {
      beats[i] = { ...beats[i], breathLabel: label };
    }
  }

  return { beats, totalSyllables, trailingBreathBeats: trailing };
}

function makeBeat(
  words: string[],
  isBreath: boolean,
  syllables?: number,
): BeatSlot {
  const syl = syllables ?? words.reduce((s, w) => s + countSyllables(w), 0);
  const slots = slotsForSyllables(syl);
  const breath = breathFromSlots(slots, isBreath || syl === 0);
  return {
    label: subdivisionLabel(syl),
    words,
    syllables: syl,
    isBreath: isBreath || syl === 0,
    hasBreathRoom: breath.hasBreathRoom,
    breathLabel: breath.breathLabel,
    slots,
    openSlots: breath.openSlots,
  };
}

export function flowPatternFromBeats(beats: BeatSlot[]): string {
  return beats.map((b) => b.syllables).join("-");
}

export function subdivisionScheme(beats: BeatSlot[]): string {
  return beats.map((b) => b.label).join("  |  ");
}
