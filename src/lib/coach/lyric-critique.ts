/**
 * Deterministic lyric critique with multiple rewrite options that keep
 * the user's narrative direction (no fake LLM scores).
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
  title: string;
  tip: string;
  /** @deprecated use options */
  suggestion?: string;
  /** 2–3 rewrites that still fit the bar's narrative */
  options: string[];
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

const CLICHE: {
  re: RegExp;
  tip: string;
  /** replacements that keep the bar’s meaning but kill the stock phrase */
  swaps: string[];
}[] = [
  {
    re: /\bin the game\b/i,
    tip: "Cliché flex — too generic for a strong bar.",
    swaps: ["in these streets", "on this block", "in this booth"],
  },
  {
    re: /\bon the grind\b/i,
    tip: "Overused hustle phrase — ear tunes out.",
    swaps: ["on the late shift", "through unpaid nights", "on the third rewrite"],
  },
  {
    re: /\brags to riches\b/i,
    tip: "Stock story arc — needs a fresh angle.",
    swaps: [
      "from empty fridge to full fridge",
      "from borrowed coats to my own",
      "from nothing counted to everything owed",
    ],
  },
  {
    re: /\bmoney on my mind\b/i,
    tip: "Worn-out hook language.",
    swaps: ["numbers on my mind", "rent on my mind", "bail on my mind"],
  },
];

function swapPhrase(text: string, re: RegExp, swap: string): string {
  return text.replace(re, swap).replace(/\s+/g, " ").trim();
}

function endClean(word: string) {
  return cleanWord(word);
}

function rebuildBar(
  words: string[],
  wordIndex: number,
  replacement: string,
): string {
  const next = words.slice();
  next[wordIndex] = replacement;
  return next.join(" ");
}

function fillerOptions(words: string[], wordIndex: string | number, word: string) {
  const wi = Number(wordIndex);
  const without = words.filter((_, i) => i !== wi).join(" ");
  const c = endClean(word);
  const swaps: Record<string, string[]> = {
    just: ["(cut it)", "only", "still"],
    like: ["(cut it)", "as if", "the way"],
    really: ["(cut it)", "truly", "deadass"],
    very: ["(cut it)", "mad", "pure"],
    basically: ["(cut it)", "plain", "straight"],
    literally: ["(cut it)", "for real", "word-for-word"],
    actually: ["(cut it)", "in fact", "nah —"],
    kinda: ["almost", "half", "(commit — pick the real word)"],
    sorta: ["almost", "half", "(commit — pick the real word)"],
  };
  const alts = swaps[c] || ["(cut it)", "replace with a sharper word"];
  return alts.map((a) =>
    a.startsWith("(cut")
      ? without || "(empty — rewrite the bar)"
      : rebuildBar(words, wi, a.replace(/^\(commit.*\)$/, word)),
  );
}

function punchOptions(words: string[], last: string): string[] {
  const base = words.slice(0, -1).join(" ");
  const stem = endClean(last);
  return [
    `${base} ${stem || "truth"}`.trim(),
    `${base} forever`.trim(),
    `${base} heavier`.trim(),
    `${base} in stone`.trim(),
  ].filter((s, i, arr) => s.split(/\s+/).length >= words.length - 1 && arr.indexOf(s) === i);
}

function rhymeOptions(words: string[], prevEnd: string): string[] {
  const base = words.slice(0, -1).join(" ");
  const prev = endClean(prevEnd);
  // Cheap phonetic cousins — not a rhyming dictionary, but directional
  const pool = [
    prev,
    prev.endsWith("ing") ? prev.replace(/ing$/, "in'") : `${prev}in'`,
    prev.length > 3 ? `${prev.slice(0, -1)}y` : `${prev}y`,
    `${prev}er`,
  ];
  return pool.map((p) => `${base} ${p}`.trim());
}

export function critiqueLyrics(
  bars: string[],
  styleId: LyricStyleId,
): { byBar: BarCritiqueSummary[]; flat: WordCritique[] } {
  const style = getStyleOption(styleId);
  const [lo, hi] = style.targetSyl;
  const flat: WordCritique[] = [];
  const endWords = bars.map((b) => {
    const words = tokenizeLine(b);
    return words[words.length - 1] || "";
  });
  const endKeys = endWords.map((w) => wordRhymeKey(w));

  bars.forEach((text, barIndex) => {
    const words = tokenizeLine(text);
    const syl = words.reduce((n, w) => n + countSyllables(w), 0);

    if (syl > hi + 2 && words.length) {
      const mid = Math.floor(words.length / 2);
      const left = words.slice(0, mid).join(" ");
      const right = words.slice(mid).join(" ");
      flat.push({
        barIndex,
        wordIndex: mid,
        word: words[mid],
        kind: "density",
        title: "Flow too crowded",
        tip: `This bar is ${syl} syllables; ${style.label} wants ~${lo}–${hi}.`,
        options: [
          `Split → Bar A: “${left}” / Bar B: “${right}”`,
          `Trim fillers and keep: “${words.filter((w) => !FILLERS.has(endClean(w))).join(" ")}”`,
          `Cut the middle cluster “${words.slice(Math.max(0, mid - 1), mid + 2).join(" ")}”`,
        ],
      });
    } else if (syl > 0 && syl < lo - 2 && words.length) {
      const last = words[words.length - 1];
      flat.push({
        barIndex,
        wordIndex: words.length - 1,
        word: last,
        kind: "density",
        title: "Flow too empty",
        tip: `Only ${syl} syllables — under ${style.label} target (${lo}–${hi}).`,
        options: [
          `${text} in the silence`,
          `${text} with the lights off`,
          `${text} — no safety net`,
        ],
      });
    }

    words.forEach((word, wordIndex) => {
      const c = endClean(word);
      if (FILLERS.has(c)) {
        const opts = fillerOptions(words, wordIndex, word);
        flat.push({
          barIndex,
          wordIndex,
          word,
          kind: "filler",
          title: "Flow not good enough",
          tip: `“${word}” is filler — costs a syllable without adding meaning.`,
          suggestion: opts[0],
          options: opts.slice(0, 3),
        });
      }
    });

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
          tip: `“${word}” already appeared in this bar — accidental repeat.`,
          options: [
            rebuildBar(words, wordIndex, `${c}er`),
            rebuildBar(words, wordIndex, "echo"),
            rebuildBar(words, wordIndex, "shadow"),
          ],
        });
      } else {
        seen.set(c, wordIndex);
      }
    });

    if (words.length) {
      const last = words[words.length - 1];
      const lc = endClean(last);
      if (WEAK_ENDS.has(lc) || (countSyllables(last) === 1 && last.length <= 2)) {
        const opts = punchOptions(words, last);
        flat.push({
          barIndex,
          wordIndex: words.length - 1,
          word: last,
          kind: "punchline",
          title: "Punchline too weak",
          tip: `Bar ends on “${last}” — soft landing.`,
          suggestion: opts[0],
          options: opts.slice(0, 3),
        });
      }

      const key = endKeys[barIndex];
      if (key && bars.length >= 2 && barIndex > 0) {
        const neighbors = [endKeys[barIndex - 1], endKeys[barIndex + 1]].filter(
          Boolean,
        );
        const rhymesSomeone = neighbors.some((k) => k === key);
        if (!rhymesSomeone) {
          const opts = rhymeOptions(words, endWords[barIndex - 1] || last);
          flat.push({
            barIndex,
            wordIndex: words.length - 1,
            word: last,
            kind: "rhyme",
            title: "Rhyme not locked",
            tip: `“${last}” doesn’t rhyme with the bar before/after.`,
            options: opts.slice(0, 3),
          });
        }
      }
    }

    for (const c of CLICHE) {
      if (c.re.test(text)) {
        const idx = Math.max(
          0,
          words.findIndex((w) => c.re.test(w)),
        );
        flat.push({
          barIndex,
          wordIndex: idx,
          word: words[idx] || words[0],
          kind: "wordplay",
          title: "Wordplay not good enough",
          tip: c.tip,
          options: c.swaps.map((s) => swapPhrase(text, c.re, s)).slice(0, 3),
        });
      }
    }

    let streak = 0;
    let streakStart = 0;
    words.forEach((word, wordIndex) => {
      if (countSyllables(word) === 1 && endClean(word).length <= 4) {
        if (streak === 0) streakStart = wordIndex;
        streak++;
        if (streak === 5) {
          const chunk = words.slice(streakStart, streakStart + 5);
          flat.push({
            barIndex,
            wordIndex: streakStart,
            word: words[streakStart],
            kind: "flow",
            title: "Flow not good enough",
            tip: "Five+ tiny words in a row — choppy and unmusical.",
            options: [
              words
                .map((w, i) =>
                  i === streakStart
                    ? chunk.slice(0, 2).join("")
                    : i > streakStart && i < streakStart + 2
                      ? ""
                      : w,
                )
                .filter(Boolean)
                .join(" "),
              `${words.slice(0, streakStart).join(" ")} ${chunk.join("-")} ${words.slice(streakStart + 5).join(" ")}`.trim(),
              [
                ...words.slice(0, streakStart),
                chunk.slice(0, 3).join(" "),
                ...words.slice(streakStart + 5),
              ]
                .filter(Boolean)
                .join(" "),
            ],
          });
        }
      } else {
        streak = 0;
      }
    });
  });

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
          tip: `“${word}” was already in the previous bar.`,
          options: [
            rebuildBar(b, wordIndex, "again"),
            rebuildBar(b, wordIndex, `${c}ed`),
            rebuildBar(b, wordIndex, "shadow"),
          ],
        });
      }
    });
  }

  // Ensure every critique has 2–3 real bar options that keep the narrative
  for (const f of flat) {
    if (!f.options?.length) {
      const bar = bars[f.barIndex] || "";
      const ws = tokenizeLine(bar);
      f.options = [
        f.suggestion || rebuildBar(ws, f.wordIndex, `${endClean(f.word)}ed`),
        rebuildBar(ws, f.wordIndex, "truth"),
        rebuildBar(ws, f.wordIndex, "weight"),
      ].slice(0, 3);
    }
    f.options = f.options.filter(Boolean).slice(0, 3);
  }

  const byBar: BarCritiqueSummary[] = bars.map((_, barIndex) => ({
    barIndex,
    syllables: tokenizeLine(bars[barIndex] || "").reduce(
      (n, w) => n + countSyllables(w),
      0,
    ),
    issues: flat.filter((f) => f.barIndex === barIndex),
  }));

  return { byBar, flat };
}

export function critiqueKey(c: WordCritique) {
  return `${c.barIndex}:${c.wordIndex}:${c.kind}`;
}
