import { distributeToBeats, flowPatternFromBeats } from "./beats";
import { buildFlowSummary, beginnerGuideTips } from "./flow";
import { fetchLyrics } from "./lyrics";
import { assignRhymeLetters, buildRhymeAnalysis, rhymeTips } from "./rhyme";
import { activeRhymeKeys, wordRhymeKey } from "./rhyme-words";
import { cleanWord, tokenizeLine } from "./syllables";
import type { AnalyzeResult, BarRow } from "./types";
import {
  extractYouTubeId,
  fetchYouTubeMeta,
  parseArtistTitle,
} from "./youtube";
import type { TimedLine } from "./sync";

function newAnalyzeId(): string {
  return `a_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function lyricsToBars(
  lyrics: string,
  timedLines: TimedLine[] | null = null,
): { bars: BarRow[]; rhymeScheme: string } {
  const lines = lyrics
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const { letters, scheme, keys, endWords, keyToLetter } =
    assignRhymeLetters(lines);
  const active = activeRhymeKeys(keyToLetter, keys);

  const bars: BarRow[] = lines.map((line, index) => {
    const { beats, totalSyllables, trailingBreathBeats, strongWords } =
      distributeToBeats(line);

    const rhymeWordLetters: Record<string, string> = {};
    const endKey = keys[index];
    const endLetter = letters[index];
    // Always color the line-ending if it’s in a repeating rhyme family
    if (endKey && endLetter && endLetter !== "–" && active.has(endKey)) {
      const bareEnd = cleanWord(endWords[index]);
      if (bareEnd) rhymeWordLetters[bareEnd] = endLetter;
    }
    // Also color clear internal echoes of active families
    for (const w of tokenizeLine(line)) {
      const bare = cleanWord(w);
      if (!bare || bare.length < 5) continue;
      if (rhymeWordLetters[bare]) continue;
      const k = wordRhymeKey(w);
      if (!k || k.length < 3 || !active.has(k)) continue;
      const letter = keyToLetter.get(k);
      if (letter) rhymeWordLetters[bare] = letter;
    }

    const timed = timedLines?.[index] || null;

    return {
      index,
      line,
      beats,
      totalSyllables,
      trailingBreathBeats,
      rhymeKey: endKey,
      rhymeLetter: endLetter,
      endWord: endWords[index],
      flowPattern: flowPatternFromBeats(beats),
      rhymeWordLetters,
      strongWords,
      startSec: timed ? timed.startSec : null,
      endSec: timed ? timed.endSec : null,
    };
  });

  return { bars, rhymeScheme: scheme };
}

function finalize(
  partial: Omit<
    AnalyzeResult,
    | "analyzeId"
    | "rhymeAnalysis"
    | "beginnerTips"
    | "rhymeScheme"
    | "flowSummary"
    | "bars"
    | "hasSync"
  > & { lyrics: string; timedLines: TimedLine[] | null; bpm: number | null },
): AnalyzeResult {
  const { bars, rhymeScheme } = lyricsToBars(
    partial.lyrics,
    partial.timedLines,
  );
  const lines = partial.lyrics
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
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
    hasSync: Boolean(partial.timedLines && partial.timedLines.length > 0),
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
  let timedLines: TimedLine[] | null = null;
  let bpm: number | null = null;

  if (!lyrics) {
    const hit = await fetchLyrics(artist, title);
    if (hit) {
      lyrics = hit.lyrics;
      lyricsSource = hit.source;
      timedLines = hit.timedLines;
      bpm = hit.bpm;
    }
  }

  if (!lyrics) {
    throw new Error(
      `Detected “${artist} – ${title}” but couldn’t fetch lyrics. Open manual lyrics, paste them, and analyze again.`,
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
    timedLines,
    bpm,
  });
}

export const DEMO_LYRICS = `I wake up early in the morning light
Coffee in my hand I'm feeling right
City humming like a bass drum line
Counting every beat until it's mine
Step into the pocket hold it tight
Ride the hi-hat through the night
If I miss a breath I find the space
Take the rest then back on pace
Write a simple bar then flip the flow
Sparse then dense then let it go
Rhyme the ending soft or rhyme it hard
Map the colors like a cheat card`;

/** Demo timed at 86 BPM, 2.79s per bar, start at 0 */
function demoTimed(): TimedLine[] {
  const lines = DEMO_LYRICS.split("\n");
  const barDur = (60 / 86) * 4;
  return lines.map((text, index) => ({
    index,
    text,
    startSec: index * barDur,
    endSec: (index + 1) * barDur,
  }));
}

export function analyzeDemo(): AnalyzeResult {
  const timedLines = demoTimed();
  return finalize({
    videoId: "",
    videoTitle: "Demo Groove — FlowBar Practice Track",
    artist: "FlowBar",
    title: "Practice Groove",
    lyrics: DEMO_LYRICS,
    lyricsSource: "demo",
    isDemo: true,
    timedLines,
    bpm: 86,
  });
}
