import { syllable } from "syllable";

const CONTRACTIONS: Record<string, number> = {
  "i'm": 1,
  "you're": 1,
  "we're": 1,
  "they're": 1,
  "it's": 1,
  "that's": 1,
  "what's": 1,
  "who's": 1,
  "there's": 1,
  "here's": 1,
  "can't": 1,
  "won't": 1,
  "don't": 1,
  "didn't": 2,
  "isn't": 2,
  "aren't": 1,
  "wasn't": 2,
  "weren't": 1,
  "hasn't": 2,
  "haven't": 2,
  "hadn't": 2,
  "wouldn't": 2,
  "couldn't": 2,
  "shouldn't": 2,
  "ain't": 1,
  "y'all": 1,
  gonna: 2,
  wanna: 2,
  gotta: 2,
  kinda: 2,
  sorta: 2,
  outta: 2,
  lemme: 2,
  gimme: 2,
};

export function cleanWord(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^[^a-z']+|[^a-z']+$/g, "")
    .replace(/'+/g, "'");
}

export function countSyllables(word: string): number {
  const w = cleanWord(word);
  if (!w) return 0;
  if (CONTRACTIONS[w] != null) return CONTRACTIONS[w];
  const n = syllable(w);
  return Math.max(1, n);
}

export function tokenizeLine(line: string): string[] {
  return line
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

export function lineSyllableCount(line: string): number {
  return tokenizeLine(line).reduce((sum, w) => sum + countSyllables(w), 0);
}
