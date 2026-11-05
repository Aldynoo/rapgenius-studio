/**
 * Beat-accurate flow guide.
 * All hits are scheduled on the AudioContext clock — not SpeechSynthesis
 * (which cannot stay on a hip-hop grid). Each syllable is a short “mouth”
 * formant blip so different flow arrangements sound rhythmically different.
 */

export type TimedGuideWord = {
  word: string;
  /** Time from bar start (after count-in), seconds */
  atSec: number;
  emphasis?: boolean;
  /** How long the mouth sound lasts (seconds) */
  durSec?: number;
  breathBefore?: "full" | "quick" | "optional";
  syllables?: number;
};

export type GuideListener = (ev: {
  kind: "countin" | "breath" | "word" | "beat" | "done";
  beat?: number;
  wordIndex?: number;
  word?: string;
  breath?: string;
}) => void;

let activeAbort: AbortController | null = null;
let activeCtx: AudioContext | null = null;

export function stopGuide() {
  activeAbort?.abort();
  activeAbort = null;
  if (activeCtx) {
    void activeCtx.close().catch(() => undefined);
    activeCtx = null;
  }
}

function clickAt(ctx: AudioContext, t: number, accent: boolean) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = "square";
  o.frequency.value = accent ? 1050 : 700;
  g.gain.setValueAtTime(accent ? 0.09 : 0.05, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
  o.connect(g);
  g.connect(ctx.destination);
  o.start(t);
  o.stop(t + 0.05);
}

function breathNoise(
  ctx: AudioContext,
  t: number,
  kind: "full" | "quick" | "optional",
) {
  const dur = kind === "full" ? 0.26 : kind === "quick" ? 0.13 : 0.08;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const env = Math.sin((i / len) * Math.PI);
    data[i] =
      (Math.random() * 2 - 1) * env * (kind === "optional" ? 0.035 : 0.1);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = kind === "full" ? 850 : 1300;
  filter.Q.value = 0.65;
  const g = ctx.createGain();
  src.connect(filter);
  filter.connect(g);
  g.connect(ctx.destination);
  src.start(t);
}

/**
 * Soft “murmur” syllable — two partials through a lowpass so it feels mouth-like,
 * but onset is sample-accurate on the AudioContext timeline.
 */
function murmurSyllable(
  ctx: AudioContext,
  t: number,
  opts: { emphasis?: boolean; durSec: number; pitchHz: number },
) {
  const dur = Math.max(0.05, Math.min(0.42, opts.durSec));
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, t);
  master.gain.exponentialRampToValueAtTime(
    opts.emphasis ? 0.22 : 0.12,
    t + 0.012,
  );
  master.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  master.connect(ctx.destination);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = opts.emphasis ? 1400 : 900;
  filter.Q.value = 0.8;
  filter.connect(master);

  const f0 = opts.pitchHz;
  const o1 = ctx.createOscillator();
  o1.type = "sawtooth";
  o1.frequency.value = f0;
  const g1 = ctx.createGain();
  g1.gain.value = 0.55;
  o1.connect(g1);
  g1.connect(filter);

  const o2 = ctx.createOscillator();
  o2.type = "triangle";
  o2.frequency.value = f0 * 2.05;
  const g2 = ctx.createGain();
  g2.gain.value = 0.25;
  o2.connect(g2);
  g2.connect(filter);

  o1.start(t);
  o2.start(t);
  o1.stop(t + dur + 0.02);
  o2.stop(t + dur + 0.02);
}

function wait(signal: AbortSignal, ms: number) {
  return new Promise<void>((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const id = window.setTimeout(() => resolve(), ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(id);
        resolve();
      },
      { once: true },
    );
  });
}

function schedule(signal: AbortSignal, ms: number, fn: () => void) {
  if (ms < 0) ms = 0;
  const id = window.setTimeout(() => {
    if (!signal.aborted) fn();
  }, ms);
  signal.addEventListener("abort", () => clearTimeout(id), { once: true });
}

/**
 * Count-in + one bar of beat-locked murmur hits.
 * Visual events are scheduled from the same AudioContext times as the sounds.
 */
export async function playMurmurGuide(opts: {
  bpm: number;
  words: TimedGuideWord[];
  metronome?: boolean;
  bars?: number;
  onEvent?: GuideListener;
}): Promise<void> {
  stopGuide();
  const ac = new AbortController();
  activeAbort = ac;
  const { bpm, words, metronome = true, bars = 1, onEvent } = opts;
  const beatSec = 60 / Math.max(40, bpm);
  const barSec = beatSec * 4;

  const ctx = new AudioContext();
  activeCtx = ctx;
  try {
    if (ctx.state === "suspended") await ctx.resume();

    const t0 = ctx.currentTime + 0.08;

    // Count-in (4 beats)
    for (let i = 0; i < 4; i++) {
      const t = t0 + i * beatSec;
      clickAt(ctx, t, i === 0);
      schedule(ac.signal, (t - ctx.currentTime) * 1000, () =>
        onEvent?.({ kind: "countin", beat: i + 1 }),
      );
    }

    const barStart = t0 + 4 * beatSec;

    for (let bar = 0; bar < bars; bar++) {
      const thisBar = barStart + bar * barSec;

      if (metronome) {
        for (let i = 0; i < 4; i++) {
          const t = thisBar + i * beatSec;
          clickAt(ctx, t, i === 0);
          schedule(ac.signal, (t - ctx.currentTime) * 1000, () =>
            onEvent?.({ kind: "beat", beat: i + 1 }),
          );
        }
      }

      words.forEach((w, i) => {
        const at = thisBar + w.atSec;
        if (w.breathBefore) {
          const bt = at - (w.breathBefore === "full" ? 0.28 : 0.14);
          breathNoise(ctx, Math.max(thisBar, bt), w.breathBefore);
          schedule(ac.signal, (Math.max(thisBar, bt) - ctx.currentTime) * 1000, () =>
            onEvent?.({
              kind: "breath",
              breath: w.breathBefore,
              wordIndex: i,
            }),
          );
        }

        const nextAt = words[i + 1]?.atSec ?? w.atSec + beatSec * 0.5;
        const gap = Math.max(0.06, nextAt - w.atSec);
        const dur = w.durSec ?? Math.min(0.36, gap * 0.85);
        const pitch = w.emphasis ? 165 : 125 + (i % 3) * 8;

        murmurSyllable(ctx, at, {
          emphasis: w.emphasis,
          durSec: dur,
          pitchHz: pitch,
        });

        schedule(ac.signal, (at - ctx.currentTime) * 1000, () =>
          onEvent?.({ kind: "word", wordIndex: i, word: w.word }),
        );
      });
    }

    const endAt = barStart + bars * barSec + 0.15;
    await wait(ac.signal, Math.max(0, (endAt - ctx.currentTime) * 1000));
    if (!ac.signal.aborted) onEvent?.({ kind: "done" });
  } finally {
    if (activeCtx === ctx) {
      await ctx.close().catch(() => undefined);
      activeCtx = null;
    }
    if (activeAbort === ac) activeAbort = null;
  }
}

/**
 * Place words on an exact 16th (or triplet) grid according to flow mode.
 * This is what makes Original vs Double-time vs Triplet sound different.
 */
export function timedWordsFromPlacement(
  placement: {
    word: string;
    beat: 1 | 2 | 3 | 4;
    emphasis: boolean;
    pauseAfter: boolean;
    syllables?: number;
  }[],
  bpm: number,
  mode?: string,
): TimedGuideWord[] {
  const beatSec = 60 / Math.max(40, bpm);
  const n = placement.length;
  if (!n) return [];

  const times: number[] = new Array(n).fill(0);

  if (mode === "doubletime") {
    // Pack entire line into beats 1–2 (8 sixteenths), rest 3–4 silent
    const slot = (beatSec * 2) / n;
    for (let i = 0; i < n; i++) times[i] = i * slot;
  } else if (mode === "triplet") {
    // 3 slots per beat → 12 across the bar
    const trip = beatSec / 3;
    for (let i = 0; i < n; i++) {
      times[i] = Math.min(beatSec * 4 - trip, i * trip);
    }
  } else if (mode === "laidback") {
    // Even across bar, then nudge +1/16 behind (except first)
    const sixteenth = beatSec / 4;
    for (let i = 0; i < n; i++) {
      const base = (i / n) * beatSec * 4;
      times[i] = Math.min(beatSec * 4 - sixteenth, base + (i === 0 ? 0 : sixteenth));
    }
  } else if (mode === "aggressive") {
    // Cluster on beats 1 & 3; leave holes on 2 & into 4
    const half = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) {
      if (i < half) {
        times[i] = (i / half) * beatSec * 0.85; // beat 1 window
      } else {
        const j = i - half;
        const rest = n - half;
        times[i] = beatSec * 2 + (j / Math.max(1, rest)) * beatSec * 0.85; // beat 3
      }
    }
  } else if (mode === "rhythmic") {
    // Front-load 1–3, leave beat 4 sparse (last word near end of 3 / start of 4)
    for (let i = 0; i < n; i++) {
      const t = i / Math.max(1, n - 1);
      // map 0→1 into 0→3.15 beats (leave space on 4)
      times[i] = t * beatSec * 3.15;
    }
  } else {
    // original — even across full bar, snapped toward beat buckets from placement
    const byBeat: number[][] = [[], [], [], []];
    placement.forEach((p, i) => byBeat[p.beat - 1].push(i));
    for (let b = 0; b < 4; b++) {
      const idxs = byBeat[b];
      idxs.forEach((wi, j) => {
        const sixteenth = beatSec / 4;
        times[wi] =
          b * beatSec +
          (idxs.length <= 1
            ? 0
            : (j / idxs.length) * (beatSec - sixteenth * 0.25));
      });
    }
  }

  // Apply pauseAfter as a push of later words
  let push = 0;
  const out: TimedGuideWord[] = [];
  for (let i = 0; i < n; i++) {
    const p = placement[i];
    const atSec = times[i] + push;
    const nextBase =
      i + 1 < n ? times[i + 1] + push : atSec + beatSec * 0.4;
    const gap = Math.max(0.07, nextBase - atSec);
    out.push({
      word: p.word,
      atSec,
      emphasis: p.emphasis,
      durSec: Math.min(0.34, gap * (p.emphasis ? 0.95 : 0.75)),
      syllables: p.syllables,
    });
    if (p.pauseAfter) push += beatSec * 0.2;
  }
  return out;
}

/** Even distribution with breath gaps carved out of the bar. */
export function timedWordsWithBreath(
  words: string[],
  bpm: number,
  breaths: {
    afterWordIndex: number;
    kind: "full" | "quick" | "optional" | "hard";
  }[],
): TimedGuideWord[] {
  const beatSec = 60 / Math.max(40, bpm);
  const barSec = beatSec * 4;
  const breathBefore = new Map<number, "full" | "quick" | "optional">();
  for (const b of breaths) {
    if (b.kind === "hard") continue;
    if (b.afterWordIndex === -1) breathBefore.set(0, b.kind);
    else breathBefore.set(b.afterWordIndex + 1, b.kind);
  }

  // Reserve time for breaths, distribute remaining evenly
  let reserved = 0;
  for (const kind of breathBefore.values()) {
    reserved += kind === "full" ? 0.28 : kind === "quick" ? 0.14 : 0.08;
  }
  const usable = Math.max(barSec * 0.5, barSec - reserved - 0.05);
  const step = usable / Math.max(1, words.length);
  const out: TimedGuideWord[] = [];
  let cursor = 0;
  words.forEach((word, i) => {
    const br = breathBefore.get(i);
    if (br) {
      cursor += br === "full" ? 0.28 : br === "quick" ? 0.14 : 0.08;
    }
    out.push({
      word,
      atSec: Math.min(cursor, barSec - 0.05),
      emphasis: i === words.length - 1,
      durSec: Math.min(0.32, step * 0.8),
      breathBefore: br,
    });
    cursor += step;
  });
  return out;
}
