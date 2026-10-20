import { distributeToBeats, flowPatternFromBeats } from "./beats";
import { buildFlowSummary, beginnerGuideTips } from "./flow";
import { fetchLyrics } from "./lyrics";
import { assignRhymeLetters, rhymeTips } from "./rhyme";
import type { AnalyzeResult, BarRow } from "./types";
import {
  extractYouTubeId,
  fetchYouTubeMeta,
  parseArtistTitle,
} from "./youtube";

export function lyricsToBars(lyrics: string): {
  bars: BarRow[];
  rhymeScheme: string;
} {
  const lines = lyrics
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const { letters, scheme, keys } = assignRhymeLetters(lines);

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
      flowPattern: flowPatternFromBeats(beats),
    };
  });

  return { bars, rhymeScheme: scheme };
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
      // Prefer canonical names from lyrics DB when title parse is messy
      if (!manualArtist) {
        // keep detected artist unless empty
      }
    }
  }

  if (!lyrics) {
    throw new Error(
      `Detected “${artist} – ${title}” but couldn’t fetch lyrics. Paste lyrics manually and analyze again.`,
    );
  }

  const { bars, rhymeScheme } = lyricsToBars(lyrics);
  const flowSummary = buildFlowSummary(bars);
  const beginnerTips = [
    ...beginnerGuideTips(rhymeScheme, flowSummary),
    ...rhymeTips(rhymeScheme, bars.map((b) => b.rhymeLetter)),
    ...flowSummary.styleHints.slice(0, 3),
  ];

  // de-dupe tips
  const seen = new Set<string>();
  const uniqueTips = beginnerTips.filter((t) => {
    if (seen.has(t)) return false;
    seen.add(t);
    return true;
  });

  return {
    videoId,
    videoTitle: meta.title,
    artist,
    title,
    lyrics,
    lyricsSource: lyricsSource || "unknown",
    bars,
    rhymeScheme,
    flowSummary,
    beginnerTips: uniqueTips,
  };
}

/** Demo track for offline / failed-fetch teaching */
export const DEMO_LYRICS = `I wake up early in the morning light
Coffee in my hand I'm feeling right
City humming like a bass drum line
Counting every beat until it's mine
Step into the pocket hold it tight
Ride the hi-hat through the night
If I miss a breath I find the space
Green means rest then back on pace
Write a simple bar then flip the flow
Sparse then dense then let it go
Rhyme the ending soft or rhyme it hard
Map the letters like a cheat card`;

export function analyzeDemo(): AnalyzeResult {
  const { bars, rhymeScheme } = lyricsToBars(DEMO_LYRICS);
  const flowSummary = buildFlowSummary(bars);
  return {
    videoId: "",
    videoTitle: "Demo Groove — FlowBar Practice Track",
    artist: "FlowBar",
    title: "Practice Groove",
    lyrics: DEMO_LYRICS,
    lyricsSource: "demo",
    isDemo: true,
    bars,
    rhymeScheme,
    flowSummary,
    beginnerTips: beginnerGuideTips(rhymeScheme, flowSummary),
  };
}
