/**
 * Era-specific cadence engines for Legendary Flow Lab.
 * Timing profiles change how murmur syllables sit on the kick–clap grid.
 * Technical feel only — no copyrighted lyrics or voice clones.
 */

import { tokenizeLine, countSyllables } from "@/lib/syllables";
import {
  playMurmurGuide,
  type EmphasisStyle,
  type GuideListener,
  type TimedGuideWord,
} from "@/lib/coach/murmur";

export type CadenceProfileId =
  // Tupac
  | "pac-early"
  | "pac-matw"
  | "pac-all-eyez"
  // Eminem eras
  | "em-sslp"
  | "em-mmlp-tes"
  | "em-relapse"
  | "em-mtbmb-tdoss"
  // Biggie
  | "big-rtd"
  | "big-lad"
  // Nas
  | "nas-illmatic"
  | "nas-stillmatic"
  // Kendrick
  | "kdot-s80"
  | "kdot-gkmc"
  | "kdot-tpab"
  | "kdot-mm"
  // Jay-Z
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
};

export type ArtistLab = {
  id: string;
  artist: string;
  color: string;
  soft: string;
  eras: EraDef[];
};

/** Place syllables for a named legendary cadence profile. */
export function scheduleLegendCadence(
  line: string,
  bpm: number,
  profile: CadenceProfileId,
): TimedGuideWord[] {
  const words = tokenizeLine(line);
  const n = words.length;
  if (!n) return [];
  const beatSec = 60 / Math.max(40, bpm);
  const barSec = beatSec * 4;
  const times: number[] = new Array(n).fill(0);
  const styles: (EmphasisStyle | undefined)[] = new Array(n).fill(undefined);

  const even = (spanBeats: number, lag = 0) => {
    for (let i = 0; i < n; i++) {
      times[i] =
        lag + (i / Math.max(1, n)) * beatSec * spanBeats;
    }
  };

  switch (profile) {
    case "pac-early":
      // On-kick assertive — words hug 1 and 3
      even(3.6, 0);
      styles[n - 1] = "strong";
      styles[Math.floor(n / 2)] = "punch";
      break;
    case "pac-matw":
      // Conversational, behind slightly, emotional stretch on landings
      even(3.8, beatSec * 0.12);
      styles[n - 1] = "stretch";
      if (n > 3) styles[2] = "strong";
      break;
    case "pac-all-eyez":
      // Anthemic: space on 2, punch end of bar
      for (let i = 0; i < n; i++) {
        const t = i / Math.max(1, n - 1);
        times[i] = t < 0.45 ? t * beatSec * 1.6 : beatSec * 2 + (t - 0.45) * beatSec * 3.2;
      }
      styles[n - 1] = "stretch";
      styles[0] = "strong";
      break;

    case "em-sslp":
      // Raw SSLP: aggressive clusters, clipped punches, syncopated holes
      {
        const half = Math.ceil(n * 0.55);
        for (let i = 0; i < n; i++) {
          if (i < half) times[i] = (i / half) * beatSec * 1.1;
          else
            times[i] =
              beatSec * 2.1 +
              ((i - half) / Math.max(1, n - half)) * beatSec * 1.5;
        }
        styles[0] = "punch";
        styles[half - 1] = "punch";
        styles[n - 1] = "strong";
      }
      break;
    case "em-mmlp-tes":
      // Dense multisyllabic machine — near-constant 16ths with internal accents
      {
        const slot = barSec / Math.max(n, 12);
        for (let i = 0; i < n; i++) times[i] = Math.min(barSec - 0.05, i * slot);
        for (let i = 2; i < n; i += 3) styles[i] = "strong";
        styles[n - 1] = "stretch";
      }
      break;
    case "em-relapse":
      // Accent play / character stagger — off-kilter then snap
      for (let i = 0; i < n; i++) {
        const base = (i / n) * barSec;
        const wobble = (i % 2 === 0 ? -1 : 1) * beatSec * 0.08;
        times[i] = Math.max(0, Math.min(barSec - 0.05, base + wobble));
        if (i % 4 === 0) styles[i] = "punch";
      }
      styles[n - 1] = "soft";
      break;
    case "em-mtbmb-tdoss":
      // Mature: clear pocket storytelling, technical burst mid-bar
      {
        const third = Math.ceil(n / 3);
        for (let i = 0; i < n; i++) {
          if (i < third) times[i] = (i / third) * beatSec * 1.5;
          else if (i < third * 2)
            times[i] =
              beatSec * 1.6 +
              ((i - third) / third) * beatSec * 0.9; // denser mid
          else
            times[i] =
              beatSec * 2.8 +
              ((i - third * 2) / Math.max(1, n - third * 2)) * beatSec * 1.1;
        }
        styles[third] = "punch";
        styles[n - 1] = "stretch";
      }
      break;

    case "big-rtd":
      // Classic behind-the-beat pocket
      even(3.7, beatSec * 0.18);
      styles[n - 1] = "stretch";
      break;
    case "big-lad":
      // Smoother, longer vowels, glide into clap
      even(3.9, beatSec * 0.1);
      for (let i = 0; i < n; i++) styles[i] = i === n - 1 ? "stretch" : "soft";
      styles[Math.floor(n * 0.6)] = "strong";
      break;

    case "nas-illmatic":
      // Detailed, slightly ahead storyteller, crisp consonants feel
      even(3.85, beatSec * 0.04);
      styles[Math.floor(n / 2)] = "strong";
      styles[n - 1] = "stretch";
      break;
    case "nas-stillmatic":
      // Heavier bounce, more space for punchlines
      for (let i = 0; i < n; i++) {
        const t = i / Math.max(1, n - 1);
        times[i] = t * beatSec * 3.2;
      }
      styles[n - 1] = "punch";
      break;

    case "kdot-s80":
      // Hungry / urgent double feel early
      {
        const slot = (beatSec * 2.2) / n;
        for (let i = 0; i < n; i++) times[i] = i * slot;
        styles[n - 1] = "punch";
      }
      break;
    case "kdot-gkmc":
      // Narrative scenes — conversational then snap
      even(3.7, beatSec * 0.08);
      styles[Math.floor(n * 0.7)] = "punch";
      styles[n - 1] = "strong";
      break;
    case "kdot-tpab":
      // Jazz-leaning triplets + stretch
      {
        const trip = beatSec / 3;
        for (let i = 0; i < n; i++) times[i] = Math.min(barSec - trip, i * trip);
        styles[n - 1] = "stretch";
      }
      break;
    case "kdot-mm":
      // Quiet / loud dynamic — soft open, strong close
      even(3.6, beatSec * 0.15);
      for (let i = 0; i < Math.floor(n / 2); i++) styles[i] = "soft";
      styles[n - 1] = "strong";
      break;

    case "jay-rd":
      // Cold talk-rap on the kick
      even(3.5, 0);
      styles[n - 1] = "strong";
      break;
    case "jay-blueprint":
      // Confident lag into clap, wordplay pause before end
      even(3.6, beatSec * 0.14);
      if (n > 2) {
        // Push last word later = pause before punch
        times[n - 1] = Math.min(barSec - 0.08, times[n - 1] + beatSec * 0.2);
        styles[n - 1] = "punch";
      }
      break;
    case "jay-modern":
      // Sparse luxury pocket
      for (let i = 0; i < n; i++) {
        times[i] = (i / Math.max(1, n - 1)) * beatSec * 3.0 + beatSec * 0.2;
      }
      styles[n - 1] = "stretch";
      break;
  }

  // Clamp + build words; mark longest content word if no style
  let longest = 0;
  words.forEach((w, i) => {
    if (countSyllables(w) >= countSyllables(words[longest])) longest = i;
  });
  if (!styles[longest]) styles[longest] = "strong";

  return words.map((word, i) => {
    const next = i + 1 < n ? times[i + 1] : times[i] + beatSec * 0.4;
    const gap = Math.max(0.07, next - times[i]);
    const style = styles[i];
    return {
      word,
      atSec: Math.max(0, Math.min(barSec - 0.04, times[i])),
      emphasis: !!style,
      emphasisStyle: style,
      durSec: Math.min(
        style === "stretch" ? 0.52 : style === "punch" ? 0.12 : 0.34,
        gap * (style === "stretch" ? 1.1 : style === "punch" ? 0.5 : 0.8),
      ),
      syllables: countSyllables(word),
    };
  });
}

export async function playLegendGuide(
  line: string,
  bpm: number,
  profile: CadenceProfileId,
  onEvent?: GuideListener,
) {
  const words = scheduleLegendCadence(line, bpm, profile);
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
        id: "pac-early",
        label: "Early / 2Pacalypse",
        years: "91–93",
        feel: "On the kick, urgent, straight-ahead",
        howToRap: "Hit downbeats hard. Short phrases. Land meaning words on 1 and 3.",
        impact: "Force and clarity over decoration.",
        lyrical: "Direct statements — less maze, more message.",
        example: "Wake up early write the pain until the morning feels honest",
        note: "Assertive pocket — ride the kick, don't hide behind the clap.",
      },
      {
        id: "pac-matw",
        label: "Me Against the World",
        years: "94–95",
        feel: "Conversational lag, emotional stretch",
        howToRap: "Sit slightly behind. Stretch the last word of each thought.",
        impact: "Vulnerability lands louder than volume.",
        lyrical: "Diary bars — scene + feeling in the same line.",
        example: "I told the night my secrets just to keep the daylight quiet",
        note: "Behind the beat = weight. Stretch endings.",
      },
      {
        id: "pac-all-eyez",
        label: "All Eyez / Makaveli energy",
        years: "96",
        feel: "Anthem open + punch close",
        howToRap: "Wide vowels early, then snap the last hit.",
        impact: "Crowd energy without losing the dagger at the end.",
        lyrical: "Big picture flex mixed with personal stakes.",
        example: "Whole city watching every step I take toward the fire",
        note: "Space on the two — then own the landing.",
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
        id: "em-sslp",
        label: "SSLP era",
        years: "99",
        feel: "Raw aggression, clipped punches, holes for shock",
        howToRap: "Cluster hard on 1, pause, smash again mid-bar.",
        impact: "Shock cadence — silence is a weapon.",
        lyrical: "Confrontational punchlines, less polish, more spit.",
        example: "Scratch the vinyl spit the venom till the speakers start to bleed",
        note: "Punch · gap · punch. Don't fill every sixteenth.",
      },
      {
        id: "em-mmlp-tes",
        label: "MMLP / TES / Encore era",
        years: "00–04",
        feel: "Dense multisyllabic machine",
        howToRap: "Near-constant syllable stream; accent every 3rd hit.",
        impact: "Technical overload that still rhymes inside the rhyme.",
        lyrical: "Internal chains + end schemes stacked.",
        example: "Mental pencil pressure sentence measures I invent forever",
        note: "Clarity at speed. Accents keep the ear from drowning.",
      },
      {
        id: "em-relapse",
        label: "Relapse era",
        years: "09",
        feel: "Accent stagger, character timing, off-kilter then snap",
        howToRap: "Alternate early/late micro-timing; soft land weird endings.",
        impact: "Unsettling rhythm = character without mimicking voices.",
        lyrical: "Twisted imagery, precise consonants.",
        example: "Twist the pattern break the pocket then I lock it back in place",
        note: "Wobble on purpose — then prove you can snap to grid.",
      },
      {
        id: "em-mtbmb-tdoss",
        label: "MTBMB / TDOSS era",
        years: "20–24",
        feel: "Mature storytelling pocket + mid-bar tech burst",
        howToRap: "Calm open, dense middle, stretched emotional close.",
        impact: "Adult weight — technique serves the story.",
        lyrical: "Reflection + craft; punchlines earned.",
        example: "I rebuilt the quiet parts of me then let the chorus take the blame",
        note: "Dynamics: soft → dense → land.",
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
        id: "big-rtd",
        label: "Ready to Die pocket",
        years: "94",
        feel: "Deep behind the kick, effortless",
        howToRap: "Lag a 16th. Let the clap catch you.",
        impact: "Confidence without rushing.",
        lyrical: "Street detail in smooth sentences.",
        example: "Soft seat cold drink whole week looking like a highlight",
        note: "If you're on top of the kick, you're too eager.",
      },
      {
        id: "big-lad",
        label: "Life After Death glide",
        years: "97",
        feel: "Longer vowels, smoother transitions",
        howToRap: "Almost legato — soft syllables, strong rhyme land.",
        impact: "Luxury flow — never frantic.",
        lyrical: "Storytelling with room to breathe.",
        example: "Paint the evening slow enough the whole block hears me thinking",
        note: "Glide. Don't stab unless it's the punchline.",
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
        id: "nas-illmatic",
        label: "Illmatic lens",
        years: "94",
        feel: "Crisp storytelling, slightly ahead",
        howToRap: "Clear consonants. Image every bar.",
        impact: "Authority through detail.",
        lyrical: "Cinema in 4 bars — specific nouns.",
        example: "Steam on the window draws a map of every block I claimed",
        note: "See it, then say it on time.",
      },
      {
        id: "nas-stillmatic",
        label: "Stillmatic / later bounce",
        years: "01+",
        feel: "Heavier bounce, punchline space",
        howToRap: "Leave room before the dagger word.",
        impact: "Veteran timing — less prove, more place.",
        lyrical: "Wisdom + wit.",
        example: "They rushed the ending I just waited for the perfect frame",
        note: "Pause is lyrical too.",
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
        id: "kdot-s80",
        label: "Section.80 hunger",
        years: "11",
        feel: "Urgent early packing",
        howToRap: "Front-load energy; punch the exit.",
        impact: "Youthful pressure on the grid.",
        lyrical: "Ideas spill fast — keep consonants clean.",
        example: "City lights arguing with my patience every single night",
        note: "Hunger cadence — don't get comfortable.",
      },
      {
        id: "kdot-gkmc",
        label: "GKMC narrative",
        years: "12",
        feel: "Scene talk then snap",
        howToRap: "Conversational until the plot turn — then punch.",
        impact: "Story flips hit harder than flexes.",
        lyrical: "Character + consequence.",
        example: "I kept my voice low when the truth got heavy in the room",
        note: "Narrate, then strike.",
      },
      {
        id: "kdot-tpab",
        label: "TPAB jazz / triplet",
        years: "15",
        feel: "Triplet roll, stretched vowels",
        howToRap: "Feel 1-trip-let; stretch the emotional word.",
        impact: "Music-first cadence.",
        lyrical: "Abstract image + rhythm experiment.",
        example: "Breath turns trumpet when the pocket starts to lean and sway",
        note: "Triplet body, human ending.",
      },
      {
        id: "kdot-mm",
        label: "Mr. Morale dynamic",
        years: "22",
        feel: "Quiet open → strong close",
        howToRap: "Soft first half, own the last word.",
        impact: "Therapy cadence — contrast is the hook.",
        lyrical: "Interior conflict said plainly.",
        example: "I whispered every fear I had then spoke the ending loud",
        note: "Dynamic range is the technique.",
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
        id: "jay-rd",
        label: "Reasonable Doubt ice",
        years: "96",
        feel: "Cold talk on the kick",
        howToRap: "Speech speed, locked to 1 — no begging the pocket.",
        impact: "Menace through calm.",
        lyrical: "Coded flex, dense implication.",
        example: "I don't raise my voice the deal already raised the room",
        note: "Talk it. Don't perform desperation.",
      },
      {
        id: "jay-blueprint",
        label: "Blueprint confidence",
        years: "01",
        feel: "Lag + pause before punchline",
        howToRap: "Sit back; leave a hole; drop the line.",
        impact: "Wordplay needs air.",
        lyrical: "Setup → payoff like a closing argument.",
        example: "They count the paper I count the patience in the move",
        note: "The pause is the punch.",
      },
      {
        id: "jay-modern",
        label: "Modern sparse luxury",
        years: "13+",
        feel: "Fewer words, more weight each",
        howToRap: "Don't fill the bar. Make every hit expensive.",
        impact: "Status cadence — space = power.",
        lyrical: "Economy. One image does the work of eight.",
        example: "Less noise more signal when the whole room leans to listen",
        note: "If it fits spoken slow, it fits rapped sparse.",
      },
    ],
  },
];
