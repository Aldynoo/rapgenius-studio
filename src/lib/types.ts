export type SubdivName = "1" | "e" | "&" | "a";

export type SubdivSlot = {
  name: SubdivName;
  /** True when a syllable lands on this 16th */
  filled: boolean;
};

export type BeatSlot = {
  /** Subdivision label: "1", "1 &", "1 & a", "1 e & a", or "—" for rest */
  label: string;
  /** Words sitting in this beat */
  words: string[];
  /** Syllable count in this beat (0 = rest / breath) */
  syllables: number;
  /** True when this beat is fully empty */
  isBreath: boolean;
  /** True when any open 16th exists (partial or full rest) */
  hasBreathRoom: boolean;
  /** How much breath room, e.g. "1 beat", "½ beat (& + a)" */
  breathLabel?: string;
  /** Per-16th fill map inside the beat */
  slots: SubdivSlot[];
  /** Open slot names available to breathe / rest */
  openSlots: SubdivName[];
};

export type BarRow = {
  index: number;
  line: string;
  beats: [BeatSlot, BeatSlot, BeatSlot, BeatSlot];
  totalSyllables: number;
  trailingBreathBeats: number;
  rhymeKey: string;
  rhymeLetter: string;
  /** Last word used for end-rhyme */
  endWord: string;
  flowPattern: string;
};

export type RhymeChunk = {
  startBar: number;
  endBar: number;
  pattern: string;
  name: string;
  plainEnglish: string;
  howItWorks: string;
  writeTip: string;
  letters: string[];
  endWords: string[];
};

export type RhymeAnalysis = {
  /** Compact letter string in 4-bar groups */
  scheme: string;
  /** Dominant named scheme across the song */
  dominantName: string;
  dominantPattern: string;
  chunks: RhymeChunk[];
  /** Letter → example end words */
  letterExamples: Record<string, string[]>;
  /** Teaching copy */
  primer: string[];
  howToBuild: { name: string; pattern: string; example: string; tip: string }[];
};

export type AnalyzeResult = {
  videoId: string;
  videoTitle: string;
  artist: string;
  title: string;
  lyrics: string;
  lyricsSource: string;
  isDemo?: boolean;
  /** Unique per request so the player/UI remounts on re-analyze */
  analyzeId: string;
  bars: BarRow[];
  rhymeScheme: string;
  rhymeAnalysis: RhymeAnalysis;
  flowSummary: FlowSummary;
  beginnerTips: string[];
};

export type FlowSummary = {
  scheme: string;
  dominantPattern: string;
  avgSyllablesPerBar: number;
  density: "sparse" | "balanced" | "dense" | "packed";
  styleHints: string[];
  patternCounts: Record<string, number>;
  /** Named feel for the dominant pattern */
  dominantFeel: string;
  writeDrills: string[];
};
