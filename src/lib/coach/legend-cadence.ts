/**
 * Legendary cadence engines — 2 feels per artist.
 * Words are assigned onto the kick–clap grid (beats 1–4) with real density
 * on every beat when the bar has enough syllables. Technique only.
 */

import { tokenizeLine, countSyllables } from "@/lib/syllables";
import {
  playMurmurGuide,
  type EmphasisStyle,
  type GuideListener,
  type TimedGuideWord,
} from "@/lib/coach/murmur";

export type CadenceProfileId =
  | "pac-street"
  | "pac-emotion"
  | "em-technical"
  | "em-raw"
  | "big-pocket"
  | "big-smooth"
  | "nas-detail"
  | "nas-punch"
  | "kdot-story"
  | "kdot-dynamic"
  | "jay-cold"
  | "jay-punch"
  // legacy ids → remapped in normalizeProfile
  | "pac-early"
  | "pac-matw"
  | "pac-all-eyez"
  | "em-sslp"
  | "em-mmlp-tes"
  | "em-relapse"
  | "em-mtbmb-tdoss"
  | "big-rtd"
  | "big-lad"
  | "nas-illmatic"
  | "nas-stillmatic"
  | "kdot-s80"
  | "kdot-gkmc"
  | "kdot-tpab"
  | "kdot-mm"
  | "jay-rd"
  | "jay-blueprint"
  | "jay-modern";

export type EraDef = {
  id: CadenceProfileId;
  label: string;
  years: string;
  feel: string;
  howToRap: string;
  impact: string;
  lyrical: string;
  example: string;
  note: string;
  /** Relative word density per beat 1–4 (must be > 0 each) */
  beatWeights: [number, number, number, number];
};

export type ArtistLab = {
  id: string;
  artist: string;
  color: string;
  soft: string;
  eras: EraDef[];
};

const LEGACY: Record<string, CadenceProfileId> = {
  "pac-early": "pac-street",
  "pac-matw": "pac-emotion",
  "pac-all-eyez": "pac-emotion",
  "em-sslp": "em-raw",
  "em-mmlp-tes": "em-technical",
  "em-relapse": "em-raw",
  "em-mtbmb-tdoss": "em-technical",
  "big-rtd": "big-pocket",
  "big-lad": "big-smooth",
  "nas-illmatic": "nas-detail",
  "nas-stillmatic": "nas-punch",
  "kdot-s80": "kdot-dynamic",
  "kdot-gkmc": "kdot-story",
  "kdot-tpab": "kdot-dynamic",
  "kdot-mm": "kdot-story",
  "jay-rd": "jay-cold",
  "jay-blueprint": "jay-punch",
  "jay-modern": "jay-punch",
};

export function normalizeProfile(id: string): CadenceProfileId {
  return (LEGACY[id] || id) as CadenceProfileId;
}

/**
 * Left-to-right word → beat assignment using weights.
 * With 4+ words, every beat gets ≥1 word (no empty clap lane).
 */
export function assignWordsToBeats(
  wordCount: number,
  weights: [number, number, number, number],
): (1 | 2 | 3 | 4)[] {
  if (wordCount <= 0) return [];
  const totalW = weights.reduce((a, b) => a + b, 0) || 1;
  const counts = [0, 0, 0, 0];

  if (wordCount >= 4) {
    for (let b = 0; b < 4; b++) counts[b] = 1;
    let remaining = wordCount - 4;
    while (remaining > 0) {
      let best = 0;
      let bestScore = -Infinity;
      for (let b = 0; b < 4; b++) {
        const ideal = (weights[b] / totalW) * wordCount;
        const score = ideal - counts[b];
        if (score > bestScore) {
          bestScore = score;
          best = b;
        }
      }
      counts[best]++;
      remaining--;
    }
  } else {
    // 1–3 words: place on heaviest beats in order 1→4
    const order = [0, 1, 2, 3].sort((a, b) => weights[b] - weights[a]);
    for (let i = 0; i < wordCount; i++) counts[order[i]] = 1;
    // Ensure chronological: if beat 3 got a word but beat 1 empty with 1 word, fix
    const active = counts
      .map((c, b) => (c > 0 ? b : -1))
      .filter((b) => b >= 0)
      .sort((a, b) => a - b);
    counts[0] = counts[1] = counts[2] = counts[3] = 0;
    active.forEach((b, i) => {
      if (i < wordCount) counts[b] = 1;
    });
    // Prefer spreading to early beats for very short bars
    if (wordCount === 1) {
      counts[0] = counts[1] = counts[2] = counts[3] = 0;
      counts[0] = 1;
    } else if (wordCount === 2) {
      counts[0] = counts[1] = counts[2] = counts[3] = 0;
      counts[0] = 1;
      counts[2] = 1;
    } else if (wordCount === 3) {
      counts[0] = counts[1] = counts[2] = counts[3] = 0;
      counts[0] = 1;
      counts[1] = 1;
      counts[2] = 1;
    }
  }

  const out: (1 | 2 | 3 | 4)[] = [];
  for (let b = 0; b < 4; b++) {
    for (let k = 0; k < counts[b]; k++) {
      out.push((b + 1) as 1 | 2 | 3 | 4);
    }
  }
  return out;
}

function timesFromBeats(
  beats: (1 | 2 | 3 | 4)[],
  bpm: number,
  lagSixteenths = 0,
): number[] {
  const beatSec = 60 / Math.max(40, bpm);
  const lag = lagSixteenths * (beatSec / 4);
  const byBeat: number[][] = [[], [], [], []];
  beats.forEach((b, i) => byBeat[b - 1].push(i));
  const times = new Array(beats.length).fill(0);
  for (let b = 0; b < 4; b++) {
    const idxs = byBeat[b];
    idxs.forEach((wi, j) => {
      const slot =
        idxs.length <= 1 ? 0.08 : (j / idxs.length) * 0.85;
      times[wi] = b * beatSec + slot * beatSec + lag;
    });
  }
  return times;
}

export function scheduleLegendCadence(
  line: string,
  bpm: number,
  profile: CadenceProfileId,
): TimedGuideWord[] {
  const id = normalizeProfile(profile);
  const words = tokenizeLine(line);
  const n = words.length;
  if (!n) return [];

  const era =
    ARTIST_LABS.flatMap((a) => a.eras).find((e) => e.id === id) ||
    ARTIST_LABS[0].eras[0];

  const lag =
    id === "pac-emotion" || id === "big-pocket" || id === "jay-punch"
      ? 1
      : id === "big-smooth"
        ? 0.5
        : 0;

  const beatAssign = assignWordsToBeats(n, era.beatWeights);
  const times = timesFromBeats(beatAssign, bpm, lag);
  const styles: (EmphasisStyle | undefined)[] = new Array(n).fill(undefined);

  // Emphasis personality
  styles[n - 1] =
    id === "em-raw" || id === "nas-punch" || id === "jay-punch"
      ? "punch"
      : id === "pac-emotion" || id === "big-smooth" || id === "kdot-story"
        ? "stretch"
        : "strong";
  if (n > 2) {
    if (id === "em-technical") {
      for (let i = 2; i < n; i += 3) styles[i] = styles[i] || "strong";
    }
    if (id === "em-raw" || id === "pac-street") {
      styles[0] = "punch";
      styles[Math.floor(n / 2)] = "punch";
    }
    if (id === "kdot-dynamic") {
      for (let i = 0; i < Math.floor(n / 2); i++) styles[i] = styles[i] || "soft";
      styles[n - 1] = "strong";
    }
    if (id === "jay-cold") styles[0] = "strong";
  }

  const beatSec = 60 / Math.max(40, bpm);
  return words.map((word, i) => {
    const next = i + 1 < n ? times[i + 1] : times[i] + beatSec * 0.4;
    const gap = Math.max(0.07, next - times[i]);
    const style = styles[i];
    return {
      word,
      atSec: times[i],
      emphasis: !!style,
      emphasisStyle: style,
      durSec: Math.min(
        style === "stretch" ? 0.52 : style === "punch" ? 0.12 : 0.34,
        gap * (style === "stretch" ? 1.1 : style === "punch" ? 0.5 : 0.8),
      ),
      syllables: countSyllables(word),
      beat: beatAssign[i],
    };
  });
}

export async function playLegendGuide(
  line: string,
  bpm: number,
  profile: CadenceProfileId,
  onEvent?: GuideListener,
) {
  const words = scheduleLegendCadence(line, bpm, normalizeProfile(profile));
  await playMurmurGuide({ bpm, words, groove: true, bars: 1, onEvent });
}

export const ARTIST_LABS: ArtistLab[] = [
  {
    id: "pac",
    artist: "Tupac-inspired",
    color: "#f0a202",
    soft: "rgba(240,162,2,0.15)",
    eras: [
      {
        id: "pac-street",
        label: "Street / message",
        years: "on-beat",
        feel: "Clear, assertive — words ride every kick and clap",
        howToRap: "Stay readable. Hit 1 and 3 harder, but still talk through 2 and 4.",
        impact: "Force through clarity, not empty claps.",
        lyrical: "Direct statements — message over maze.",
        example: "Wake up early write the pain until the morning feels honest",
        note: "Full-bar conversational — no ghost clap.",
        // Slightly heavier on kicks, but all four live
        beatWeights: [1.3, 1.0, 1.3, 1.0],
      },
      {
        id: "pac-emotion",
        label: "Emotional / story",
        years: "behind",
        feel: "Behind the pocket, stretch the landing",
        howToRap: "Lag a 16th. Fill the bar; stretch the last word.",
        impact: "Weight from delay, not from skipping beats.",
        lyrical: "Diary bars — scene + feeling.",
        example: "I told the night my secrets just to keep the daylight quiet",
        note: "Laid pocket across all four beats.",
        beatWeights: [1.1, 1.1, 1.1, 1.2],
      },
    ],
  },
  {
    id: "em",
    artist: "Eminem-inspired",
    color: "#3dbbff",
    soft: "rgba(61,187,255,0.15)",
    eras: [
      {
        id: "em-technical",
        label: "Technical dense",
        years: "MMLP–TES feel",
        feel: "Multisyllabic machine across the whole bar",
        howToRap: "Keep syllables moving on every beat; accent internals.",
        impact: "Overwhelm with craft, not silence.",
        lyrical: "Internal chains + end schemes.",
        example: "Mental pencil pressure sentence measures I invent forever",
        note: "Dense on 1–4 — technical means full grid.",
        beatWeights: [1.2, 1.2, 1.2, 1.2],
      },
      {
        id: "em-raw",
        label: "Raw / punchy",
        years: "SSLP feel",
        feel: "Aggressive clusters with intentional holes — still uses the clap",
        howToRap: "Punch on kick, answer on clap, never leave the bar one-sided.",
        impact: "Shock + reply.",
        lyrical: "Confrontational punchlines.",
        example: "Scratch the vinyl spit the venom till the speakers start to bleed",
        note: "Heavy 1 & 3, but 2 & 4 still catch words.",
        beatWeights: [1.5, 0.9, 1.5, 0.9],
      },
    ],
  },
  {
    id: "big",
    artist: "Biggie-inspired",
    color: "#3dd68c",
    soft: "rgba(61,214,140,0.15)",
    eras: [
      {
        id: "big-pocket",
        label: "Deep pocket",
        years: "RTD feel",
        feel: "Behind the kick, smooth through the clap",
        howToRap: "Lag into every beat — especially the clap.",
        impact: "Confidence without rushing.",
        lyrical: "Street detail, smooth sentences.",
        example: "Soft seat cold drink whole week looking like a highlight",
        note: "Clap is where the cool sits — never empty.",
        beatWeights: [1.0, 1.3, 1.0, 1.3],
      },
      {
        id: "big-smooth",
        label: "Smooth glide",
        years: "LAD feel",
        feel: "Long vowels, even glide across the bar",
        howToRap: "Legato through 1–4; stretch the rhyme.",
        impact: "Luxury flow.",
        lyrical: "Storytelling with room.",
        example: "Paint the evening slow enough the whole block hears me thinking",
        note: "Even spread, soft landings.",
        beatWeights: [1.1, 1.1, 1.1, 1.2],
      },
    ],
  },
  {
    id: "nas",
    artist: "Nas-inspired",
    color: "#e6c35c",
    soft: "rgba(230,195,92,0.15)",
    eras: [
      {
        id: "nas-detail",
        label: "Detail / cinema",
        years: "Illmatic feel",
        feel: "Crisp storytelling on every beat",
        howToRap: "Image each pocket. Clear consonants on kick and clap.",
        impact: "Authority through detail.",
        lyrical: "Specific nouns.",
        example: "Steam on the window draws a map of every block I claimed",
        note: "Full narrative grid.",
        beatWeights: [1.2, 1.1, 1.2, 1.1],
      },
      {
        id: "nas-punch",
        label: "Punchline space",
        years: "later feel",
        feel: "Set up early, dagger on the last clap",
        howToRap: "Load 1–3, leave the kill word near beat 4.",
        impact: "Veteran timing.",
        lyrical: "Wisdom + wit.",
        example: "They rushed the ending I just waited for the perfect frame",
        note: "Beat 4 gets the knife — still not empty earlier.",
        beatWeights: [1.2, 1.1, 1.3, 1.0],
      },
    ],
  },
  {
    id: "kdot",
    artist: "Kendrick-inspired",
    color: "#ff8a5c",
    soft: "rgba(255,138,92,0.15)",
    eras: [
      {
        id: "kdot-story",
        label: "Narrative scenes",
        years: "GKMC feel",
        feel: "Talk the scene across the bar, snap the turn",
        howToRap: "Conversational 1–3, land the plot beat on 4.",
        impact: "Story flips > flexes.",
        lyrical: "Character + consequence.",
        example: "I kept my voice low when the truth got heavy in the room",
        note: "Whole-bar narration.",
        beatWeights: [1.15, 1.15, 1.15, 1.2],
      },
      {
        id: "kdot-dynamic",
        label: "Dynamic / experimental",
        years: "TPAB–Morale feel",
        feel: "Soft open, denser mid, strong close — all beats live",
        howToRap: "Pull back early, stack mid-bar, own the ending.",
        impact: "Contrast is the hook.",
        lyrical: "Interior conflict.",
        example: "I whispered every fear I had then spoke the ending loud",
        note: "Dynamics without skipping the clap.",
        beatWeights: [0.9, 1.1, 1.4, 1.2],
      },
    ],
  },
  {
    id: "jay",
    artist: "Jay-Z-inspired",
    color: "#c4a5ff",
    soft: "rgba(196,165,255,0.12)",
    eras: [
      {
        id: "jay-cold",
        label: "Cold talk-rap",
        years: "RD feel",
        feel: "Speech locked to the grid — calm on every hit",
        howToRap: "Talk speed, sit on kicks and claps equally.",
        impact: "Menace through calm.",
        lyrical: "Coded flex.",
        example: "I don't raise my voice the deal already raised the room",
        note: "Even talk across 1–4.",
        beatWeights: [1.2, 1.1, 1.2, 1.1],
      },
      {
        id: "jay-punch",
        label: "Setup → punch",
        years: "Blueprint feel",
        feel: "Build early, micro-pause, drop on the clap",
        howToRap: "Load the story on 1–3; punch near 4.",
        impact: "Wordplay needs air — not empty bars.",
        lyrical: "Setup → payoff.",
        example: "They count the paper I count the patience in the move",
        note: "Space before the punch, not a vacant clap lane.",
        beatWeights: [1.2, 1.0, 1.3, 1.1],
      },
    ],
  },
];
