import { cleanWord, tokenizeLine } from "./syllables";

/** Rough end-rhyme key from spelling (good enough for beginner teaching). */
export function rhymeKey(line: string): string {
  const words = tokenizeLine(line).map(cleanWord).filter(Boolean);
  if (words.length === 0) return "";
  const last = words[words.length - 1];
  return endingSound(last);
}

function endingSound(word: string): string {
  const w = word.toLowerCase().replace(/[^a-z']/g, "");
  if (w.length <= 2) return w;

  // Drop common plural/tense endings for looser matching
  let base = w.replace(/(ing|ed|es|s)$/i, "");
  if (base.length < 2) base = w;

  // Take from last vowel cluster to end
  const match = base.match(/[aeiouy]+[^aeiouy]*$/i);
  if (match) {
    const tail = match[0].toLowerCase();
    // Normalize common near-rhymes
    return tail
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

export function assignRhymeLetters(lines: string[]): {
  letters: string[];
  scheme: string;
  keys: string[];
} {
  const keys = lines.map(rhymeKey);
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

  // Present scheme in 4-bar groups when possible
  const chunks: string[] = [];
  for (let i = 0; i < letters.length; i += 4) {
    chunks.push(letters.slice(i, i + 4).join(""));
  }
  const scheme = chunks.join(" / ");

  return { letters, scheme, keys };
}

export function rhymeTips(scheme: string, letters: string[]): string[] {
  const tips: string[] = [];
  const unique = new Set(letters.filter((l) => l !== "–"));
  tips.push(
    `Rhyme letters mark matching end sounds. Same letter = rhyme (A with A, B with B).`,
  );
  if (scheme.includes("AAAA") || /^A+$/.test(letters.join(""))) {
    tips.push(
      "This section leans on a single end-rhyme (AAAA). Strong for hooks — swap one letter to surprise.",
    );
  }
  if (scheme.includes("ABAB")) {
    tips.push(
      "ABAB is classic alternating rhyme: line 1 rhymes with 3, line 2 with 4.",
    );
  }
  if (scheme.includes("AABB")) {
    tips.push("AABB is couplet rhyme: pack two punchlines, then two more.");
  }
  if (unique.size >= 6) {
    tips.push(
      "Lots of unique letters means sparse end-rhymes — try multisyllabic or internal rhymes for denser flow.",
    );
  }
  return tips;
}
