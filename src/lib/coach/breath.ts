import { countSyllables, tokenizeLine } from "@/lib/syllables";

export type BreathKind = "full" | "quick" | "optional" | "hard";

export type BreathMark = {
  afterWordIndex: number; // -1 = before line
  kind: BreathKind;
  reason: string;
};

export type BreathLineAnalysis = {
  lineIndex: number;
  text: string;
  syllables: number;
  demand: number; // 0–1
  marks: BreathMark[];
  hard: boolean;
};

/**
 * Rule-based breath mapping from syllable density + phrase length.
 * Does not claim mic-detected breaths unless a recording pipeline exists.
 */
export function analyzeBreathMap(
  lines: string[],
  bpm: number,
): BreathLineAnalysis[] {
  const beatSec = 60 / Math.max(60, bpm);
  const barSec = beatSec * 4;

  return lines.map((text, lineIndex) => {
    const words = tokenizeLine(text);
    const syllables = words.reduce((n, w) => n + countSyllables(w), 0);
    // Comfortable speaking rate ~5–7 syll/sec for dense rap; bar window ~ barSec
    const capacity = Math.max(1, barSec * 6.5);
    const demand = Math.min(1, syllables / capacity);
    const hard = demand > 0.85 || syllables >= 16;
    const marks: BreathMark[] = [];

    if (hard) {
      marks.push({
        afterWordIndex: -1,
        kind: "full",
        reason: `High density (${syllables} syllables). Take a full breath before this bar.`,
      });
      // Mid-line quick breath after ~half the syllables
      let run = 0;
      const half = syllables / 2;
      for (let i = 0; i < words.length; i++) {
        run += countSyllables(words[i]);
        if (run >= half && i < words.length - 2) {
          marks.push({
            afterWordIndex: i,
            kind: "quick",
            reason: "Quick recovery mid-phrase so the ending stays clear.",
          });
          break;
        }
      }
      marks.push({
        afterWordIndex: words.length - 1,
        kind: "hard",
        reason: "This phrase has high breath demand — shorten or split if delivery suffers.",
      });
    } else if (demand > 0.55) {
      marks.push({
        afterWordIndex: -1,
        kind: "quick",
        reason: "Moderate density — a quick breath before the bar keeps pocket stable.",
      });
      if (words.length >= 6) {
        const mid = Math.floor(words.length / 2) - 1;
        marks.push({
          afterWordIndex: mid,
          kind: "optional",
          reason: "Optional micro-pause; keep it only if it serves the groove.",
        });
      }
    } else if (syllables <= 6 && lineIndex > 0) {
      marks.push({
        afterWordIndex: words.length - 1,
        kind: "optional",
        reason: "Sparse bar — optional space so the instrumental can breathe.",
      });
    } else {
      marks.push({
        afterWordIndex: -1,
        kind: "full",
        reason: "Comfortable density — reset breath on the bar line.",
      });
    }

    return { lineIndex, text, syllables, demand, marks, hard };
  });
}

export function breathLabel(kind: BreathKind) {
  switch (kind) {
    case "full":
      return "FULL BREATH";
    case "quick":
      return "QUICK BREATH";
    case "optional":
      return "OPTIONAL PAUSE";
    case "hard":
      return "HIGH DEMAND";
  }
}
