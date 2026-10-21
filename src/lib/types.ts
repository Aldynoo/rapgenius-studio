import type { TimedLine } from "./sync";

export type SubdivName = "1" | "e" | "&" | "a";

export type SubdivSlot = {
  name: SubdivName;
  filled: boolean;
};

export type BeatSlot = {
  label: string;
  words: string[];
  syllables: number;
  isBreath: boolean;
  hasBreathRoom: boolean;
  breathLabel?: string;
  slots: SubdivSlot[];
  openSlots: SubdivName[];
  /** Words that land on the downbeat (slot 1) — show bold */
  strongWords: string[];
};

export type BarRow = {
  index: number;
  line: string;
  beats: [BeatSlot, BeatSlot, BeatSlot, BeatSlot];
  totalSyllables: number;
  trailingBreathBeats: number;
  rhymeKey: string;
  rhymeLetter: string;
  endWord: string;
  flowPattern: string;
  /** All words in this bar that belong to a repeating rhyme family */
  rhymeWordLetters: Record<string, string>;
  /** Bare words that are strong (downbeat) */
  strongWords: string[];
  startSec: number | null;
  endSec: number | null;
};

export type RhymeAnalysis = {
  scheme: string;
  dominantName: string;
  dominantPattern: string;
  plainEnglish: string;
  /** letter → words (only families that repeat) */
  families: { letter: string; words: string[] }[];
};

export type AnalyzeResult = {
  videoId: string;
  videoTitle: string;
  artist: string;
  title: string;
  lyrics: string;
  lyricsSource: string;
  isDemo?: boolean;
  analyzeId: string;
  bars: BarRow[];
  rhymeScheme: string;
  rhymeAnalysis: RhymeAnalysis;
  flowSummary: FlowSummary;
  beginnerTips: string[];
  timedLines: TimedLine[] | null;
  bpm: number | null;
  hasSync: boolean;
};

export type FlowSummary = {
  scheme: string;
  dominantPattern: string;
  avgSyllablesPerBar: number;
  density: "sparse" | "balanced" | "dense" | "packed";
  styleHints: string[];
  patternCounts: Record<string, number>;
  dominantFeel: string;
  writeDrills: string[];
};

export type PlaybackPhase = {
  /** Active lyric row, or -1 during intro / after song */
  barIndex: number;
  beat: number;
  slot: number;
  subdiv: SubdivName;
  barProgress: number;
  songTime: number;
};
