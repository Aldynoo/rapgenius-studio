import { countSyllables, tokenizeLine } from "@/lib/syllables";
import { subdivisionLabel } from "@/lib/beats";

export type FlowVariantId =
  | "original"
  | "rhythmic"
  | "aggressive"
  | "laidback"
  | "doubletime"
  | "triplet";

export type PlacedWord = {
  word: string;
  syllables: number;
  beat: 1 | 2 | 3 | 4;
  slot: string;
  emphasis: boolean;
  pauseAfter: boolean;
};

export type FlowVariant = {
  id: FlowVariantId;
  title: string;
  tagline: string;
  why: string;
  speedHint: string;
  placement: PlacedWord[];
  grid: string[][]; // 4 beats × words in beat
};

const VARIANT_META: Record<
  FlowVariantId,
  { title: string; tagline: string; why: string; speedHint: string }
> = {
  original: {
    title: "Original",
    tagline: "Your words, even distribution across the bar",
    why: "Baseline placement — every syllable spread evenly over beats 1–4.",
    speedHint: "Match the beat at written tempo",
  },
  rhythmic: {
    title: "Better rhythmic fit",
    tagline: "Front-load meaning words, leave space on 4",
    why: "Stronger pocket: content words hit early; beat 4 opens for punch or breath.",
    speedHint: "Slightly ahead of mid-bar, settle on 4",
  },
  aggressive: {
    title: "Aggressive / punchy",
    tagline: "Staccato hits on 1 and 3, clipped endings",
    why: "Short attacks and pauses create impact — good for confrontation bars.",
    speedHint: "Punchy, shorter vowels",
  },
  laidback: {
    title: "Laid-back / space",
    tagline: "Behind the beat feel with longer vowels",
    why: "Fewer syllable attacks per beat; intentional lag sells confidence.",
    speedHint: "Drag slightly behind the kick",
  },
  doubletime: {
    title: "Double-time option",
    tagline: "Pack the line into beats 1–2, rest 3–4",
    why: "Rapid-fire half-bar then space — classic switch for hooks into verses.",
    speedHint: "2× syllable rate for first half-bar",
  },
  triplet: {
    title: "Triplet roll",
    tagline: "Group syllables in 3s across the bar",
    why: "Triplet grid softens straight 16ths and adds bounce without changing words.",
    speedHint: "Feel 1-trip-let per beat",
  },
};

function emphasize(words: string[]): Set<number> {
  const set = new Set<number>();
  if (!words.length) return set;
  // Last content word + longest content word by length
  set.add(words.length - 1);
  let best = 0;
  for (let i = 0; i < words.length; i++) {
    if (words[i].replace(/[^a-z']/gi, "").length > words[best].replace(/[^a-z']/gi, "").length) {
      best = i;
    }
  }
  set.add(best);
  return set;
}

function assignBeats(
  words: string[],
  mode: FlowVariantId,
): { beat: 1 | 2 | 3 | 4; pauseAfter: boolean }[] {
  const n = words.length;
  const out: { beat: 1 | 2 | 3 | 4; pauseAfter: boolean }[] = [];
  if (n === 0) return out;

  if (mode === "doubletime") {
    // Pack all words into beats 1–2; rest implied on 3–4 in the grid
    const half = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) {
      const beat = (i < half
        ? i < half / 2
          ? 1
          : 2
        : 2) as 1 | 2 | 3 | 4;
      out.push({ beat, pauseAfter: i === half - 1 });
    }
    return out;
  }

  if (mode === "laidback") {
    // Prefer beats 2 and 4
    for (let i = 0; i < n; i++) {
      const t = i / Math.max(1, n - 1);
      const beat = (t < 0.25 ? 1 : t < 0.5 ? 2 : t < 0.75 ? 3 : 4) as 1 | 2 | 3 | 4;
      // shift many toward later half
      const shifted = (t < 0.4 ? 2 : t < 0.7 ? 3 : 4) as 1 | 2 | 3 | 4;
      out.push({ beat: i === 0 ? 1 : shifted, pauseAfter: beat === 2 && i === Math.floor(n * 0.4) });
    }
    return out;
  }

  if (mode === "aggressive") {
    for (let i = 0; i < n; i++) {
      const t = i / Math.max(1, n - 1);
      const beat = (t < 0.35 ? 1 : t < 0.5 ? 2 : t < 0.85 ? 3 : 4) as 1 | 2 | 3 | 4;
      out.push({
        beat,
        pauseAfter: beat === 1 && i === Math.floor(n * 0.3) || beat === 3 && i === Math.floor(n * 0.75),
      });
    }
    return out;
  }

  if (mode === "rhythmic") {
    for (let i = 0; i < n; i++) {
      const t = i / Math.max(1, n - 1);
      // denser 1–3, sparse 4
      const beat = (t < 0.4 ? 1 : t < 0.7 ? 2 : t < 0.9 ? 3 : 4) as 1 | 2 | 3 | 4;
      out.push({ beat, pauseAfter: i === Math.floor(n * 0.9) - 1 });
    }
    return out;
  }

  // original + triplet: even spread
  for (let i = 0; i < n; i++) {
    const beat = (Math.min(4, Math.floor((i / n) * 4) + 1) || 1) as 1 | 2 | 3 | 4;
    out.push({ beat, pauseAfter: false });
  }
  return out;
}

export function generateFlowVariants(line: string): FlowVariant[] {
  const words = tokenizeLine(line);
  if (!words.length) return [];

  const emph = emphasize(words);
  const ids: FlowVariantId[] = [
    "original",
    "rhythmic",
    "aggressive",
    "laidback",
    "doubletime",
    "triplet",
  ];

  return ids.map((id) => {
    const meta = VARIANT_META[id];
    const beats = assignBeats(words, id);
    const placement: PlacedWord[] = words.map((word, i) => {
      const syl = countSyllables(word);
      const slot =
        id === "triplet" ? "1 and a" : subdivisionLabel(Math.min(4, syl));
      return {
        word,
        syllables: syl,
        beat: beats[i]?.beat ?? 1,
        slot,
        emphasis: emph.has(i),
        pauseAfter: !!beats[i]?.pauseAfter,
      };
    });

    const grid: string[][] = [[], [], [], []];
    for (const p of placement) {
      grid[p.beat - 1].push(p.emphasis ? p.word.toUpperCase() : p.word);
      if (p.pauseAfter) grid[p.beat - 1].push("·");
    }
    if (id === "doubletime") {
      // Explicit rest on 3–4
      if (!grid[2].length) grid[2].push("—");
      if (!grid[3].length) grid[3].push("—");
    }

    return { id, ...meta, placement, grid };
  });
}

/** Metronome + tone guide for a variant (synthetic, not artist voice). */
export async function playFlowGuide(
  variant: FlowVariant,
  bpm: number,
  opts?: { doubleTime?: boolean },
): Promise<void> {
  const ctx = new AudioContext();
  const beatSec = 60 / bpm / (opts?.doubleTime || variant.id === "doubletime" ? 2 : 1);
  const now = ctx.currentTime + 0.05;

  const click = (t: number, accent: boolean) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = accent ? 990 : 660;
    o.type = "square";
    g.gain.value = accent ? 0.08 : 0.045;
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.06);
  };

  // 1-bar count-in
  for (let i = 0; i < 4; i++) click(now + i * (60 / bpm), i === 0);

  const start = now + 4 * (60 / bpm);
  for (let i = 0; i < 4; i++) click(start + i * (60 / bpm), i === 0);

  // Syllable blips on placement
  const byBeat: PlacedWord[][] = [[], [], [], []];
  for (const p of variant.placement) byBeat[p.beat - 1].push(p);

  for (let b = 0; b < 4; b++) {
    const words = byBeat[b];
    words.forEach((w, wi) => {
      const t =
        start +
        b * (60 / bpm) +
        (wi / Math.max(1, words.length)) * (60 / bpm) * 0.85;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = w.emphasis ? 420 : 320;
      g.gain.value = w.emphasis ? 0.09 : 0.05;
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.14);
    });
  }

  const done = start + 4 * (60 / bpm) + 0.3;
  await new Promise((r) => setTimeout(r, (done - ctx.currentTime) * 1000));
  await ctx.close().catch(() => undefined);
  void beatSec;
}
