import { cleanWord, tokenizeLine } from "./syllables";

function endingSound(word: string): string {
  let w = word.toLowerCase().replace(/[^a-z']/g, "");
  if (w.length <= 2) return w;
  // Strip light endings without wrecking the stem
  w = w.replace(/n't$/i, "n").replace(/'s$/i, "").replace(/ing$/i, "").replace(/ed$/i, "");
  if (w.length > 4 && /s$/.test(w) && !/ss$|us$|is$/.test(w)) {
    w = w.slice(0, -1);
  }
  if (w.length <= 3) return w;
  // Last 3 letters = stable beginner rhyme fingerprint (light/right, line/mine, space/pace)
  return w
    .slice(-3)
    .replace(/igh/, "i")
    .replace(/ght/, "t");
}

/** Ending sound key for a single word or a full line (uses last word). */
export function wordRhymeKey(wordOrLine: string): string {
  const words = tokenizeLine(wordOrLine).map(cleanWord).filter(Boolean);
  if (words.length === 0) return "";
  return endingSound(words[words.length - 1]);
}

export function buildSongRhymeMap(lines: string[]): {
  letters: string[];
  endWords: string[];
  keys: string[];
  keyToLetter: Map<string, string>;
} {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const keys = lines.map(wordRhymeKey);
  const endWords = lines.map((l) => {
    const w = tokenizeLine(l);
    return w[w.length - 1] || "";
  });
  const keyToLetter = new Map<string, string>();
  let next = 0;
  const letters: string[] = [];
  for (const key of keys) {
    if (!key) {
      letters.push("–");
      continue;
    }
    if (!keyToLetter.has(key)) {
      keyToLetter.set(key, alphabet[next % alphabet.length]);
      next += 1;
    }
    letters.push(keyToLetter.get(key)!);
  }
  return { letters, endWords, keys, keyToLetter };
}

/** Only color rhyme families that appear at least twice. */
export function activeRhymeKeys(
  keyToLetter: Map<string, string>,
  keys: string[],
): Set<string> {
  void keyToLetter;
  const counts = new Map<string, number>();
  for (const k of keys) {
    if (!k) continue;
    counts.set(k, (counts.get(k) || 0) + 1);
  }
  const active = new Set<string>();
  for (const [k, n] of counts) {
    if (n >= 2) active.add(k);
  }
  return active;
}
