import { cleanWord, tokenizeLine } from "./syllables";
import type { RhymeAnalysis, RhymeChunk } from "./types";

export function rhymeKey(line: string): string {
  const words = tokenizeLine(line).map(cleanWord).filter(Boolean);
  if (words.length === 0) return "";
  return endingSound(words[words.length - 1]);
}

export function endWordOf(line: string): string {
  const words = tokenizeLine(line);
  return words[words.length - 1] || "";
}

function endingSound(word: string): string {
  const w = word.toLowerCase().replace(/[^a-z']/g, "");
  if (w.length <= 2) return w;

  let base = w.replace(/(ing|ed|es|s)$/i, "");
  if (base.length < 2) base = w;

  const match = base.match(/[aeiouy]+[^aeiouy]*$/i);
  if (match) {
    return match[0]
      .toLowerCase()
      .replace(/igh/, "i")
      .replace(/ough/, "o")
      .replace(/ought/, "ot")
      .replace(/ee|ea|ie/, "i")
      .replace(/oo|ue|ew/, "u")
      .replace(/ay|ai|ei/, "a")
      .replace(/ck$/, "k")
      .replace(/ph/, "f");
  }
  return base.slice(-3);
}

type NamedScheme = {
  pattern: string;
  name: string;
  plainEnglish: string;
  howItWorks: string;
  writeTip: string;
};

const KNOWN: NamedScheme[] = [
  {
    pattern: "AAAA",
    name: "Monorhyme",
    plainEnglish: "Every line ends on the same sound.",
    howItWorks:
      "Line 1, 2, 3, and 4 all rhyme with each other (light / night / right / fight).",
    writeTip:
      "Great for hooks. Pick one strong vowel sound and ride it for 4 bars, then switch.",
  },
  {
    pattern: "AABB",
    name: "Couplets",
    plainEnglish: "Two pairs: 1 rhymes with 2, then 3 rhymes with 4.",
    howItWorks:
      "Finish a thought in two lines (AA), then a new thought in the next two (BB).",
    writeTip:
      "Easiest starter scheme. Write one punchline pair, then another.",
  },
  {
    pattern: "ABAB",
    name: "Alternating",
    plainEnglish: "Skip-a-line rhymes: 1 with 3, 2 with 4.",
    howItWorks:
      "Keep two rhyme threads weaving: A _ A _ while B fills the gaps.",
    writeTip:
      "Write line 1 and 3 first (the A rhyme), then fill 2 and 4 (the B rhyme).",
  },
  {
    pattern: "ABBA",
    name: "Envelope",
    plainEnglish: "The outsides match; the insides match.",
    howItWorks: "A opens, BB sits in the middle, A closes the pocket.",
    writeTip: "Use the outer A lines as the setup and payoff; BB is the detail.",
  },
  {
    pattern: "ABCB",
    name: "Ballad / xBxB",
    plainEnglish: "Only the even lines need to rhyme.",
    howItWorks:
      "Lines 2 and 4 rhyme; 1 and 3 can be free. Very common in songs.",
    writeTip:
      "Focus energy on landing bars 2 and 4 — that’s where the ear expects the rhyme.",
  },
  {
    pattern: "AAAB",
    name: "Triple then break",
    plainEnglish: "Three matching lines, then a surprise ending.",
    howItWorks: "AAA builds expectation; B snaps it or sets up the next section.",
    writeTip: "Use B to pivot into the chorus or a new idea.",
  },
  {
    pattern: "AABA",
    name: "Pop / bridge pocket",
    plainEnglish: "Mostly A, with one different line in the middle.",
    howItWorks: "The B line is the twist inside a familiar rhyme bed.",
    writeTip: "Make B the emotional turn, then resolve back to A.",
  },
  {
    pattern: "ABCD",
    name: "Open / free rhyme",
    plainEnglish: "No end-rhymes in this 4-bar group — every ending is new.",
    howItWorks:
      "Useful for storytelling verses. Tension comes from flow and imagery, not rhyme.",
    writeTip:
      "Add internal rhymes (inside the line) so it still feels musical without end locks.",
  },
];

function classifyPattern(pattern: string): NamedScheme {
  const exact = KNOWN.find((k) => k.pattern === pattern);
  if (exact) return exact;

  const unique = new Set(pattern.replace(/–/g, "").split(""));
  if (unique.size === 1 && pattern.length >= 2) {
    return {
      pattern,
      name: "Monorhyme run",
      plainEnglish: "These lines share one end sound.",
      howItWorks: `All letters are the same (${pattern[0]}), so every ending matches.`,
      writeTip: "Keep the vowel family consistent; change the starting consonants.",
    };
  }
  if (pattern.length === 4 && pattern[0] === pattern[1] && pattern[2] === pattern[3] && pattern[0] !== pattern[2]) {
    return KNOWN.find((k) => k.pattern === "AABB")!;
  }
  if (pattern.length === 4 && pattern[0] === pattern[2] && pattern[1] === pattern[3] && pattern[0] !== pattern[1]) {
    return KNOWN.find((k) => k.pattern === "ABAB")!;
  }
  if (pattern.length === 4 && pattern[1] === pattern[3] && pattern[0] !== pattern[1]) {
    return KNOWN.find((k) => k.pattern === "ABCB")!;
  }

  return {
    pattern,
    name: "Custom pattern",
    plainEnglish: `This block spells ${pattern} — same letters still mean “these endings rhyme.”`,
    howItWorks:
      "Read left to right across four bars. Wherever you see the same letter, those line-endings share a sound.",
    writeTip:
      "To invent a scheme: decide which bars should lock (same letter) and which should surprise (new letter).",
  };
}

export function assignRhymeLetters(lines: string[]): {
  letters: string[];
  scheme: string;
  keys: string[];
  endWords: string[];
} {
  const keys = lines.map(rhymeKey);
  const endWords = lines.map(endWordOf);
  const map = new Map<string, string>();
  let next = 0;
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const letters: string[] = [];

  for (const key of keys) {
    if (!key) {
      letters.push("–");
      continue;
    }
    if (!map.has(key)) {
      map.set(key, alphabet[next % alphabet.length]);
      next += 1;
    }
    letters.push(map.get(key)!);
  }

  const chunks: string[] = [];
  for (let i = 0; i < letters.length; i += 4) {
    chunks.push(letters.slice(i, i + 4).join(""));
  }

  return { letters, scheme: chunks.join(" / "), keys, endWords };
}

export function buildRhymeAnalysis(lines: string[]): RhymeAnalysis {
  const { letters, scheme, endWords } = assignRhymeLetters(lines);
  const chunks: RhymeChunk[] = [];
  const nameCounts = new Map<string, { count: number; pattern: string }>();

  for (let i = 0; i < letters.length; i += 4) {
    const slice = letters.slice(i, i + 4);
    const words = endWords.slice(i, i + 4);
    if (slice.length === 0) continue;
    const pattern = slice.join("");
    const named = classifyPattern(pattern);
    chunks.push({
      startBar: i + 1,
      endBar: i + slice.length,
      pattern,
      name: named.name,
      plainEnglish: named.plainEnglish,
      howItWorks: named.howItWorks,
      writeTip: named.writeTip,
      letters: slice,
      endWords: words,
    });
    const prev = nameCounts.get(named.name) || { count: 0, pattern };
    nameCounts.set(named.name, {
      count: prev.count + 1,
      pattern: prev.pattern,
    });
  }

  let dominantName = "Custom pattern";
  let dominantPattern = chunks[0]?.pattern || "—";
  let best = 0;
  for (const [name, info] of nameCounts) {
    if (info.count > best) {
      best = info.count;
      dominantName = name;
      dominantPattern = info.pattern;
    }
  }

  const letterExamples: Record<string, string[]> = {};
  letters.forEach((letter, i) => {
    if (letter === "–") return;
    const w = endWords[i].replace(/[^\w']/g, "");
    if (!w) return;
    if (!letterExamples[letter]) letterExamples[letter] = [];
    if (
      !letterExamples[letter].some(
        (x) => x.toLowerCase() === w.toLowerCase(),
      )
    ) {
      letterExamples[letter].push(w);
    }
  });

  return {
    scheme,
    dominantName,
    dominantPattern,
    chunks,
    letterExamples,
    primer: [
      "A rhyme scheme is just a map of which line-endings sound alike.",
      "We label the first ending “A”. The next new sound becomes “B”, then “C”, and so on.",
      "Whenever an ending reuses an earlier sound, it reuses that same letter — that’s the rhyme.",
      "Colors match letters: every pink “A” word rhymes with the other pink “A” words.",
    ],
    howToBuild: KNOWN.slice(0, 6).map((k) => ({
      name: k.name,
      pattern: k.pattern,
      example: k.howItWorks,
      tip: k.writeTip,
    })),
  };
}

export function rhymeTips(analysis: RhymeAnalysis): string[] {
  return [
    `This song leans on “${analysis.dominantName}” (${analysis.dominantPattern}).`,
    analysis.chunks[0]
      ? `Bars ${analysis.chunks[0].startBar}–${analysis.chunks[0].endBar}: ${analysis.chunks[0].plainEnglish}`
      : "Read the colored end-words — same color means they rhyme.",
    "To switch schemes: keep your topic, but decide a new letter map (try AABB → ABAB).",
  ];
}
