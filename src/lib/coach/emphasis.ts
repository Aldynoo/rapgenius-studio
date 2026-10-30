import { countSyllables, tokenizeLine } from "@/lib/syllables";

export type EmphasisTip = {
  word: string;
  wordIndex: number;
  style: "strong" | "aggressive" | "stretch" | "soft";
  tip: string;
};

export type LineEmphasis = {
  lineIndex: number;
  text: string;
  tips: EmphasisTip[];
  punchlineWeak: boolean;
};

const POWER = new Set(
  [
    "never",
    "always",
    "kill",
    "die",
    "live",
    "love",
    "hate",
    "money",
    "power",
    "king",
    "queen",
    "real",
    "fake",
    "truth",
    "lie",
    "war",
    "peace",
    "fire",
    "blood",
    "god",
    "hell",
    "heaven",
    "now",
    "stop",
    "go",
    "win",
    "lose",
  ].map((w) => w.toLowerCase()),
);

export function analyzeEmphasis(lines: string[]): LineEmphasis[] {
  return lines.map((text, lineIndex) => {
    const words = tokenizeLine(text);
    const tips: EmphasisTip[] = [];
    words.forEach((word, wordIndex) => {
      const clean = word.toLowerCase().replace(/[^a-z']/g, "");
      if (POWER.has(clean)) {
        tips.push({
          word,
          wordIndex,
          style: "strong",
          tip: `Hit "${word}" harder — content word carries the line.`,
        });
      }
      if (wordIndex === words.length - 1 && countSyllables(word) >= 2) {
        tips.push({
          word,
          wordIndex,
          style: "stretch",
          tip: `Stretch the last syllable of "${word}" slightly for a stronger landing.`,
        });
      }
    });
    // Mid-line aggressive short word
    const short = words.findIndex(
      (w, i) => i > 0 && i < words.length - 1 && countSyllables(w) === 1 && w.length <= 5,
    );
    if (short >= 0 && tips.length < 3) {
      tips.push({
        word: words[short],
        wordIndex: short,
        style: "aggressive",
        tip: `Clip "${words[short]}" short and aggressive before the finish.`,
      });
    }

    const lastSyl = words.length ? countSyllables(words[words.length - 1]) : 0;
    const punchlineWeak = words.length > 0 && lastSyl === 1 && words[words.length - 1].length < 4;

    return { lineIndex, text, tips, punchlineWeak };
  });
}
