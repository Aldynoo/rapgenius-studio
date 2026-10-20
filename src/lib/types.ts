export type BeatSlot = {
  /** Subdivision label: "1", "1 &", "1 & a", "1 e & a", or "—" for rest */
  label: string;
  /** Words sitting in this beat */
  words: string[];
  /** Syllable count in this beat (0 = rest / breath) */
  syllables: number;
  /** True when this beat is empty rest space */
  isBreath: boolean;
  /** How much breath room, e.g. "1 beat", "½ beat" */
  breathLabel?: string;
};

export type BarRow = {
  index: number;
  line: string;
  beats: [BeatSlot, BeatSlot, BeatSlot, BeatSlot];
  totalSyllables: number;
  /** Trailing breath beats after the last sung syllable */
  trailingBreathBeats: number;
  rhymeKey: string;
  rhymeLetter: string;
  flowPattern: string;
};

export type AnalyzeResult = {
  /** YouTube id when available; empty string for offline demo */
  videoId: string;
  videoTitle: string;
  artist: string;
  title: string;
  lyrics: string;
  lyricsSource: string;
  /** True when using built-in practice lyrics (no YouTube embed) */
  isDemo?: boolean;
  bars: BarRow[];
  rhymeScheme: string;
  flowSummary: FlowSummary;
  beginnerTips: string[];
};

export type FlowSummary = {
  /** Overall scheme like AABA of density patterns */
  scheme: string;
  /** Most common per-bar flow pattern */
  dominantPattern: string;
  /** Average syllables per bar */
  avgSyllablesPerBar: number;
  /** Density label */
  density: "sparse" | "balanced" | "dense" | "packed";
  /** Style hints for beginners */
  styleHints: string[];
  /** Pattern frequency map */
  patternCounts: Record<string, number>;
};
