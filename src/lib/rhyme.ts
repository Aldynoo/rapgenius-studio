import type { RhymeAnalysis } from "./types";
import {
  activeRhymeKeys,
  buildSongRhymeMap,
  wordRhymeKey,
} from "./rhyme-words";

export function rhymeKey(line: string): string {
  return wordRhymeKey(line);
}

export function endWordOf(line: string): string {
  const { endWords } = buildSongRhymeMap([line]);
  return endWords[0] || "";
}

export function assignRhymeLetters(lines: string[]) {
  const { letters, keys, endWords, keyToLetter } = buildSongRhymeMap(lines);
  const chunks: string[] = [];
  for (let i = 0; i < letters.length; i += 4) {
    chunks.push(letters.slice(i, i + 4).join(""));
  }
  return {
    letters,
    scheme: chunks.join(" / "),
    keys,
    endWords,
    keyToLetter,
  };
}

function namePattern(pattern: string): { name: string; plainEnglish: string } {
  if (pattern === "AABB")
    return {
      name: "Couplets",
      plainEnglish: "Lines rhyme in pairs: 1–2 together, then 3–4 together.",
    };
  if (pattern === "ABAB")
    return {
      name: "Alternating",
      plainEnglish: "Skip-rhyme: 1 with 3, 2 with 4.",
    };
  if (pattern === "AAAA")
    return {
      name: "Same ending",
      plainEnglish: "Every line lands on the same sound — great for hooks.",
    };
  if (pattern === "ABBA")
    return {
      name: "Envelope",
      plainEnglish: "Outside lines match; the middle two match.",
    };
  if (pattern.length === 4 && pattern[1] === pattern[3])
    return {
      name: "Even-line rhyme",
      plainEnglish: "The 2nd and 4th lines rhyme — very common in songs.",
    };
  return {
    name: "Mixed pattern",
    plainEnglish:
      "Watch the colored words in the lyrics — same color means they rhyme.",
  };
}

export function buildRhymeAnalysis(lines: string[]): RhymeAnalysis {
  const { letters, scheme, keys, endWords, keyToLetter } =
    assignRhymeLetters(lines);
  const first = letters.slice(0, 4).join("");
  const named = namePattern(first || "ABCD");
  const active = activeRhymeKeys(keyToLetter, keys);

  const familyMap = new Map<string, string[]>();
  letters.forEach((letter, i) => {
    const key = keys[i];
    if (!key || !active.has(key) || letter === "–") return;
    const w = endWords[i].replace(/[^\w']/g, "");
    if (!w) return;
    if (!familyMap.has(letter)) familyMap.set(letter, []);
    const list = familyMap.get(letter)!;
    if (!list.some((x) => x.toLowerCase() === w.toLowerCase())) list.push(w);
  });

  const families = [...familyMap.entries()].map(([letter, words]) => ({
    letter,
    words,
  }));

  const counts = new Map<string, number>();
  for (let i = 0; i < letters.length; i += 4) {
    const p = letters.slice(i, i + 4).join("");
    const n = namePattern(p).name;
    counts.set(n, (counts.get(n) || 0) + 1);
  }
  let dominantName = named.name;
  let best = 0;
  for (const [n, c] of counts) {
    if (c > best) {
      best = c;
      dominantName = n;
    }
  }

  return {
    scheme,
    dominantName,
    dominantPattern: first || "—",
    plainEnglish: named.plainEnglish,
    families,
  };
}

export function rhymeTips(analysis: RhymeAnalysis): string[] {
  return [
    `Colored words in the lyrics are the rhymes — same color = same family.`,
    analysis.plainEnglish,
    `This track feels like “${analysis.dominantName}”. Steal that shape when you write.`,
  ];
}
