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

  if (zeros >= 2) return "R"; // roomy / breathy
  if (zeros === 1) return "S"; // syncopated / space on one beat
  if (max >= 4 && minSung <= 1) return "C"; // contrast / punchy
  if (parts.every((n) => n >= 2 && n <= 3)) return "E"; // even
  if (max >= 4) return "D"; // dense
  return "B"; // balanced default
}

export function buildFlowSummary(bars: BarRow[]): FlowSummary {
  const patternCounts: Record<string, number> = {};
  const familyLetters: string[] = [];

  for (const bar of bars) {
    patternCounts[bar.flowPattern] = (patternCounts[bar.flowPattern] || 0) + 1;
    familyLetters.push(patternFamily(bar.flowPattern));
  }

  // Collapse consecutive same family into scheme chunks of 4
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
  const styleHints = styleHintsFor(density, dominantPattern, bars);

  return {
    scheme: chunks.join(" / ") || "—",
    dominantPattern,
    avgSyllablesPerBar: Math.round(avg * 10) / 10,
    density,
    styleHints,
    patternCounts,
  };
}

function styleHintsFor(
  density: FlowSummary["density"],
  dominant: string,
  bars: BarRow[],
): string[] {
  const hints: string[] = [];
  hints.push(
    `Flow pattern numbers are syllables on Beat 1–4 (e.g. ${dominant} means that many syllables per beat).`,
  );
  hints.push(
    `Subdivision labels: 1 = one hit · 1 & = two · 1 & a = three · 1 e & a = four sixteenths.`,
  );

  if (density === "sparse") {
    hints.push(
      "Sparse bars leave green breath room — great for melodic singing or pausing before a punchline.",
    );
  } else if (density === "balanced") {
    hints.push(
      "Balanced density (~8–10 syllables/bar) is a solid beginner pocket: clear, not rushed.",
    );
  } else if (density === "dense") {
    hints.push(
      "Dense bars feel like double-time pockets — practice slowly, then lock to the metronome.",
    );
  } else {
    hints.push(
      "Packed bars are advanced rapid-fire. Keep consonants crisp; steal breath on green rests.",
    );
  }

  const breathBars = bars.filter((b) => b.trailingBreathBeats > 0).length;
  if (breathBars > bars.length * 0.3) {
    hints.push(
      "Many bars end with green rest beats — write short phrases and land early so the next bar hits clean.",
    );
  }

  const even = bars.filter((b) => b.flowPattern === "2-2-2-2" || b.flowPattern === "3-3-3-3").length;
  if (even > 3) {
    hints.push(
      "Even patterns (2-2-2-2 / 3-3-3-3) feel straight. Break one beat to 0 or 4 for syncopation.",
    );
  }

  return hints;
}

export function beginnerGuideTips(
  rhymeScheme: string,
  flow: FlowSummary,
): string[] {
  return [
    "Each lyric line ≈ one 4-beat bar. Tap 1-2-3-4 while you read the table.",
    `Rhyme scheme: ${rhymeScheme || "—"}. Match letters to hear the pattern.`,
    `Flow density is ${flow.density} (avg ${flow.avgSyllablesPerBar} syllables/bar).`,
    "Green cells = breath room. Inhale there so you never run out of air mid-bar.",
    "Try rewriting one bar with a different pattern (e.g. swap 2-2-2-2 → 4-0-4-0) to feel a new style.",
  ];
}
