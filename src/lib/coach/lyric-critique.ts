/**
 * Deterministic lyric critique: flag weak flow / wordplay / rhyme / density
 * spots with concrete rewrite suggestions (no fake LLM scores).
 */

import { countSyllables, tokenizeLine, cleanWord } from "@/lib/syllables";
import { wordRhymeKey } from "@/lib/rhyme-words";
import { getStyleOption, type LyricStyleId } from "@/lib/coach/lyric-layout";

export type CritiqueKind =
  | "flow"
  | "wordplay"
  | "rhyme"
  | "filler"
  | "density"
  | "punchline"
  | "repeat";

export type WordCritique = {
  barIndex: number;
  wordIndex: number;
  word: string;
  kind: CritiqueKind;
  /** Short title shown before the tip */
  title: string;
  tip: string;
  suggestion?: string;
};

export type BarCritiqueSummary = {
  barIndex: number;
  syllables: number;
  issues: WordCritique[];
};

const FILLERS = new Set(
  [
    "just",
    "like",
    "really",
    "very",
    "basically",
    "literally",
    "actually",
    "kinda",
    "sorta",
    "um",
    "uh",
    "youknow",
    "y'know",
  ].map((w) => w.toLowerCase()),
);

const WEAK_ENDS = new Set(
  ["it", "is", "a", "the", "to", "of", "and", "or", "in", "on", "up", "me", "my", "i"].map(
    (w) => w.toLowerCase(),
  ),
);

const CLICHE: { re: RegExp; tip: string; suggestion: string }[] = [
  {
    re: /\bin the game\b/i,
    tip: "Cliché flex — too generic for a strong bar.",
    suggestion: "Name a concrete place, person, or object instead of “the game”.",
  },
  {
    re: /\bon the grind\b/i,
    tip: "Overused hustle phrase — ear tunes out.",
    suggestion: "Show the grind (hours, unpaid bills, specific work) instead of naming it.",
  },
  {
    re: /\brags to riches\b/i,
    tip: "Stock story arc — needs a fresh angle.",
    suggestion: "Pick one vivid “before” detail and one “after” detail.",
  },
  {
    re: /\bmoney on my mind\b/i,
    tip: "Worn-out hook language.",
    suggestion: "Swap for a specific number, debt, or desire object.",
  },
];

const FILLER_SWAPS: Record<string, string> = {
  just: "cut “just” — the line usually hits harder without it",
  like: "drop “like” or turn it into a real simile with a sharp image",
  really: "delete “really” and pick a stronger verb/adjective",
  very: "replace “very X” with a single sharper word",
  basically: "cut “basically” — it weakens authority",
  literally: "cut “literally” unless you’re flipping it as wordplay",
  actually: "cut “actually” or use it only as a deliberate punch",
  kinda: "commit — replace “kinda” with the real word",
  sorta: "commit — replace “sorta” with the real word",
};

function endClean(word: string) {
  return cleanWord(word);
}

export function critiqueLyrics(
  bars: string[],
  styleId: LyricStyleId,
): { byBar: BarCritiqueSummary[]; flat: WordCritique[] } {
  const style = getStyleOption(styleId);
  const [lo, hi] = style.targetSyl;
  const flat: WordCritique[] = [];
  const endKeys = bars.map((b) => {
    const words = tokenizeLine(b);
    const last = words[words.length - 1] || "";
    return wordRhymeKey(last);
  });

  bars.forEach((text, barIndex) => {
    const words = tokenizeLine(text);
    const syl = words.reduce((n, w) => n + countSyllables(w), 0);

    // Density
    if (syl > hi + 2 && words.length) {
      const mid = Math.floor(words.length / 2);
      flat.push({
        barIndex,
        wordIndex: mid,
        word: words[mid],
        kind: "density",
        title: "Flow too crowded",
        tip: `This bar is ${syl} syllables; ${style.label} wants ~${lo}–${hi}. Split the bar or cut 2–3 words.`,
        suggestion: `Move “${words.slice(Math.max(0, mid - 1), mid + 2).join(" ")}” to the next bar or trim fillers.`,
      });
    } else if (syl > 0 && syl < lo - 2 && words.length) {
      flat.push({
        barIndex,
        wordIndex: words.length - 1,
        word: words[words.length - 1],
        kind: "density",
        title: "Flow too empty",
        tip: `Only ${syl} syllables — under ${style.label} target (${lo}–${hi}). Add image detail or an internal rhyme.`,
        suggestion: `Extend after “${words[words.length - 1]}” with a concrete noun or multisyllabic rhyme.`,
      });
    }

    // Fillers
    words.forEach((word, wordIndex) => {
      const c = endClean(word);
      if (FILLERS.has(c)) {
        flat.push({
          barIndex,
          wordIndex,
          word,
          kind: "filler",
          title: "Flow not good enough",
          tip: `“${word}” is filler — it costs a syllable without adding meaning.`,
          suggestion: FILLER_SWAPS[c] || `Remove “${word}” and re-read the bar aloud.`,
        });
      }
    });

    // Repeats inside bar
    const seen = new Map<string, number>();
    words.forEach((word, wordIndex) => {
      const c = endClean(word);
      if (c.length < 3) return;
      if (seen.has(c)) {
        flat.push({
          barIndex,
          wordIndex,
          word,
          kind: "repeat",
          title: "Wordplay not good enough",
          tip: `“${word}” already appeared in this bar — accidental repeat, not a motif.`,
          suggestion: `Swap the second “${word}” for a synonym or a rhyme cousin.`,
        });
      } else {
        seen.set(c, wordIndex);
      }
    });

    // Weak ending / punchline
    if (words.length) {
      const last = words[words.length - 1];
      const lc = endClean(last);
      if (WEAK_ENDS.has(lc) || (countSyllables(last) === 1 && last.length <= 2)) {
        flat.push({
          barIndex,
          wordIndex: words.length - 1,
          word: last,
          kind: "punchline",
          title: "Punchline too weak",
          tip: `Bar ends on “${last}” — soft landing. Strong bars end on image, verb, or rhyme meat.`,
          suggestion: `Rewrite the ending so the last word carries meaning (e.g. a noun you can stretch).`,
        });
      }

      // Rhyme orphan vs neighbors
      const key = endKeys[barIndex];
      if (key && bars.length >= 2) {
        const neighbors = [endKeys[barIndex - 1], endKeys[barIndex + 1]].filter(
          Boolean,
        );
        const rhymesSomeone = neighbors.some((k) => k === key);
        if (!rhymesSomeone && barIndex > 0) {
          flat.push({
            barIndex,
            wordIndex: words.length - 1,
            word: last,
            kind: "rhyme",
            title: "Rhyme not locked",
            tip: `“${last}” doesn’t rhyme with the bar before/after — fine if intentional, weak if you wanted couplets.`,
            suggestion: `Try an end word that shares the vowel cluster of the previous end rhyme, or flip to an intentional AABB later.`,
          });
        }
      }
    }

    // Clichés on whole bar
    for (const c of CLICHE) {
      if (c.re.test(text)) {
        const idx = words.findIndex((w) => c.re.test(w) || text.toLowerCase().includes(w.toLowerCase()));
        flat.push({
          barIndex,
          wordIndex: Math.max(0, idx),
          word: words[Math.max(0, idx)] || words[0],
          kind: "wordplay",
          title: "Wordplay not good enough",
          tip: c.tip,
          suggestion: c.suggestion,
        });
      }
    }

    // Monotone syllable words streak (many 1-syl in a row) — flow stiffness
    let streak = 0;
    let streakStart = 0;
    words.forEach((word, wordIndex) => {
      if (countSyllables(word) === 1 && endClean(word).length <= 4) {
        if (streak === 0) streakStart = wordIndex;
        streak++;
        if (streak === 5) {
          flat.push({
            barIndex,
            wordIndex: streakStart,
            word: words[streakStart],
            kind: "flow",
            title: "Flow not good enough",
            tip: "Five+ tiny words in a row — sounds choppy and unmusical.",
            suggestion: `Combine “${words.slice(streakStart, streakStart + 3).join(" ")}…” into fewer, heavier words.`,
          });
        }
      } else {
        streak = 0;
      }
    });
  });

  // Cross-bar immediate word repeat
  for (let i = 1; i < bars.length; i++) {
    const a = tokenizeLine(bars[i - 1]).map(endClean);
    const b = tokenizeLine(bars[i]);
    b.forEach((word, wordIndex) => {
      const c = endClean(word);
      if (c.length >= 4 && a.includes(c)) {
        flat.push({
          barIndex: i,
          wordIndex,
          word,
          kind: "repeat",
          title: "Echo without purpose",
          tip: `“${word}” was already in the previous bar — feels stuck unless it’s a hook motif.`,
          suggestion: `Change this “${word}” or turn the repeat into a deliberate anaphora (same start each bar).`,
        });
      }
    });
  }

  const byBar: BarCritiqueSummary[] = bars.map((text, barIndex) => ({
    barIndex,
    syllables: tokenizeLine(text).reduce((n, w) => n + countSyllables(w), 0),
    issues: flat.filter((f) => f.barIndex === barIndex),
  }));

  return { byBar, flat };
}

export function critiqueKey(c: WordCritique) {
  return `${c.barIndex}:${c.wordIndex}:${c.kind}`;
}
