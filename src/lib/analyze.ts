import { distributeToBeats, flowPatternFromBeats } from "./beats";
import { buildFlowSummary, beginnerGuideTips } from "./flow";
import { fetchLyrics } from "./lyrics";
import { assignRhymeLetters, buildRhymeAnalysis, rhymeTips } from "./rhyme";
import type { AnalyzeResult, BarRow } from "./types";
import {
  extractYouTubeId,
  fetchYouTubeMeta,
  parseArtistTitle,
} from "./youtube";

function newAnalyzeId(): string {
  return `a_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function lyricsToBars(lyrics: string): {
  bars: BarRow[];
  rhymeScheme: string;
} {
  const lines = lyrics
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const { letters, scheme, keys, endWords } = assignRhymeLetters(lines);

  const bars: BarRow[] = lines.map((line, index) => {
    const { beats, totalSyllables, trailingBreathBeats } =
      distributeToBeats(line);
    return {
      index,
      line,
      beats,
      totalSyllables,
      trailingBreathBeats,
      rhymeKey: keys[index],
      rhymeLetter: letters[index],
      endWord: endWords[index],
      flowPattern: flowPatternFromBeats(beats),
    };
  });

  return { bars, rhymeScheme: scheme };
}

function finalize(
  partial: Omit<AnalyzeResult, "analyzeId" | "rhymeAnalysis" | "beginnerTips" | "rhymeScheme" | "flowSummary" | "bars"> & {
    lyrics: string;
  },
): AnalyzeResult {
  const lines = partial.lyrics
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const { bars, rhymeScheme } = lyricsToBars(partial.lyrics);
  const rhymeAnalysis = buildRhymeAnalysis(lines);
  const flowSummary = buildFlowSummary(bars);
  const beginnerTips = [
    ...beginnerGuideTips(rhymeAnalysis.dominantName, flowSummary),
    ...rhymeTips(rhymeAnalysis),
    ...flowSummary.styleHints.slice(0, 2),
  ];
  const seen = new Set<string>();
  const uniqueTips = beginnerTips.filter((t) => {
    if (seen.has(t)) return false;
    seen.add(t);
    return true;
  });

  return {
    ...partial,
    analyzeId: newAnalyzeId(),
    bars,
    rhymeScheme,
    rhymeAnalysis,
    flowSummary,
    beginnerTips: uniqueTips,
  };
}

export async function analyzeYouTubeUrl(
  url: string,
  manualLyrics?: string,
  manualArtist?: string,
  manualTitle?: string,
): Promise<AnalyzeResult> {
  const videoId = extractYouTubeId(url);
  if (!videoId) {
    throw new Error("Paste a valid YouTube link (or 11-character video ID).");
  }

  const meta = await fetchYouTubeMeta(videoId);
  const parsed = parseArtistTitle(meta.title, meta.authorName);
  const artist = manualArtist?.trim() || parsed.artist;
  const title = manualTitle?.trim() || parsed.title;

  let lyrics = manualLyrics?.trim() || "";
  let lyricsSource = manualLyrics?.trim() ? "manual" : "";

  if (!lyrics) {
    const hit = await fetchLyrics(artist, title);
    if (hit) {
      lyrics = hit.lyrics;
      lyricsSource = hit.source;
    }
  }

  if (!lyrics) {
    throw new Error(
      `Detected “${artist} – ${title}” but couldn’t fetch lyrics. Open “Paste lyrics manually”, drop them in, and analyze again.`,
    );
  }

  return finalize({
    videoId,
    videoTitle: meta.title,
    artist,
    title,
    lyrics,
    lyricsSource: lyricsSource || "unknown",
    isDemo: false,
  });
}

/** Demo track — teaching-focused lyrics with clear couplets */
export const DEMO_LYRICS = `I wake up early in the morning light
Coffee in my hand I'm feeling right
City humming like a bass drum line
Counting every beat until it's mine
Step into the pocket hold it tight
Ride the hi-hat through the night
If I miss a breath I find the space
Sky-blue rest then back on pace
Write a simple bar then flip the flow
Sparse then dense then let it go
Rhyme the ending soft or rhyme it hard
Map the letters like a cheat card`;

export function analyzeDemo(): AnalyzeResult {
  return finalize({
    videoId: "",
    videoTitle: "Demo Groove — FlowBar Practice Track",
    artist: "FlowBar",
    title: "Practice Groove",
    lyrics: DEMO_LYRICS,
    lyricsSource: "demo",
    isDemo: true,
  });
}
