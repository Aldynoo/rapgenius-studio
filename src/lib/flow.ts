import type { BarRow, FlowSummary } from "./types";

function densityLabel(avg: number): FlowSummary["density"] {
  if (avg < 6) return "sparse";
  if (avg < 10) return "balanced";
  if (avg < 14) return "dense";
  return "packed";
}

function patternFamily(pattern: string): string {
  const parts = pattern.split("-").map(Number);
  const zeros = parts.filter((n) => n === 0).length;
  const max = Math.max(...parts);
  const minSung = Math.min(...parts.filter((n) => n > 0), 99);

  if (zeros >= 2) return "R";
  if (zeros === 1) return "S";
  if (max >= 4 && minSung <= 1) return "C";
  if (parts.every((n) => n >= 2 && n <= 3)) return "E";
  if (max >= 4) return "D";
  return "B";
}

function feelForPattern(pattern: string): string {
  const parts = pattern.split("-").map(Number);
  const zeros = parts.filter((n) => n === 0).length;
  if (zeros >= 2) return "Breathy / spacey — lots of rest to inhale";
  if (zeros === 1) return "Syncopated — one beat is open on purpose";
  if (parts.every((n) => n === 2)) return "Straight eighths — steady 1 & pocket";
  if (parts.every((n) => n === 3)) return "Triplet-ish — rolling 1 & a feel";
  if (parts.every((n) => n === 4)) return "Sixteenth run — rapid-fire packed bar";
  if (Math.max(...parts) >= 4) return "Punchy contrast — dense hits next to lighter beats";
  return "Conversational pocket — natural speech rhythm";
}

export function buildFlowSummary(bars: BarRow[]): FlowSummary {
  const patternCounts: Record<string, number> = {};
  const familyLetters: string[] = [];

  for (const bar of bars) {
    patternCounts[bar.flowPattern] = (patternCounts[bar.flowPattern] || 0) + 1;
    familyLetters.push(patternFamily(bar.flowPattern));
  }

  const map = new Map<string, string>();
  let next = 0;
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const remapped = familyLetters.map((f) => {
    if (!map.has(f)) {
      map.set(f, alphabet[next % alphabet.length]);
      next += 1;
    }
    return map.get(f)!;
  });

  const chunks: string[] = [];
  for (let i = 0; i < remapped.length; i += 4) {
    chunks.push(remapped.slice(i, i + 4).join(""));
  }

  const dominantPattern =
    Object.entries(patternCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ||
    "0-0-0-0";

  const avg =
    bars.length === 0
      ? 0
      : bars.reduce((s, b) => s + b.totalSyllables, 0) / bars.length;

  const density = densityLabel(avg);
  const dominantFeel = feelForPattern(dominantPattern);

  const writeDrills = [
    `Copy the dominant pocket (${dominantPattern}): write a new bar with that many syllables on beats 1–4.`,
    "Flip it: take one bar and move its last words earlier so Beat 4 becomes open breath.",
    "Style swap: rewrite the same words as 2-2-2-2 (straight), then as 4-0-4-0 (bounce).",
    "Breath drill: speak the line out loud and only inhale on sky-blue open slots.",
  ];

  const styleHints = [
    `Numbers like ${dominantPattern} mean syllables on Beat 1, 2, 3, then 4.`,
    `Inside a beat: 1 = one hit · 1 & = two · 1 & a = three · 1 e & a = four sixteenths.`,
    `Feel of this song’s main pocket: ${dominantFeel}.`,
    density === "sparse"
      ? "Sparse bars leave sky-blue rest — melodic and clear for beginners."
      : density === "balanced"
        ? "Balanced density (~8–10 syllables/bar) is the safest beginner pocket."
        : density === "dense"
          ? "Dense bars feel double-time — slow practice, then speed up."
          : "Packed bars are advanced rapid-fire — steal breath on every open 16th.",
  ];

  return {
    scheme: chunks.join(" / ") || "—",
    dominantPattern,
    avgSyllablesPerBar: Math.round(avg * 10) / 10,
    density,
    styleHints,
    patternCounts,
    dominantFeel,
    writeDrills,
  };
}

export function beginnerGuideTips(
  rhymeName: string,
  flow: FlowSummary,
): string[] {
  return [
    "Each lyric line ≈ one 4-beat bar. Tap 1-2-3-4 while you read the grid.",
    `Rhyme vibe: ${rhymeName}. Same color / letter = endings that rhyme.`,
    `Flow density is ${flow.density} (avg ${flow.avgSyllablesPerBar} syllables/bar).`,
    "Sky-blue marks breath room — even a free “&” or “e” is a place to steal air.",
    "Learn by rewriting: keep the topic, change only the rhyme map or the syllable pocket.",
  ];
}
