/**
 * Beat-accurate flow guide with kick–clap pocket + mouth murmur.
 * Everything is scheduled on the AudioContext clock.
 */

export type EmphasisStyle = "punch" | "stretch" | "strong" | "soft";

export type TimedGuideWord = {
  word: string;
  /** Time from bar start (after count-in), seconds */
  atSec: number;
  emphasis?: boolean;
  emphasisStyle?: EmphasisStyle;
  /** How long the mouth sound lasts (seconds) */
  durSec?: number;
  breathBefore?: "full" | "quick" | "optional";
  syllables?: number;
  /** Explicit beat 1–4 when placed by a cadence engine */
  beat?: 1 | 2 | 3 | 4;
};

export type GuideListener = (ev: {
  kind: "countin" | "breath" | "word" | "beat" | "done";
  beat?: number;
  wordIndex?: number;
  word?: string;
  breath?: string;
  emphasisStyle?: EmphasisStyle;
}) => void;

let activeAbort: AbortController | null = null;
/** Reused across plays — creating/closing a context every audition breaks mobile Safari & some Chromium builds. */
let sharedCtx: AudioContext | null = null;

export function stopGuide() {
  activeAbort?.abort();
  activeAbort = null;
}

async function getAudioContext(): Promise<AudioContext> {
  const AC =
    typeof window !== "undefined"
      ? window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext
      : undefined;
  if (!AC) throw new Error("Web Audio is not supported in this browser");
  if (!sharedCtx || sharedCtx.state === "closed") {
    sharedCtx = new AC();
  }
  if (sharedCtx.state === "suspended") {
    await sharedCtx.resume();
  }
  return sharedCtx;
}

function safeExpGain(g: AudioParam, value: number, t: number) {
  const v = Math.max(0.0001, value);
  try {
    g.exponentialRampToValueAtTime(v, t);
  } catch {
    g.linearRampToValueAtTime(v, t);
  }
}

/** Classic rap pocket: kick on 1 & 3, clap/snare on 2 & 4 */
function kickAt(ctx: AudioContext, t: number) {
  try {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(150, t);
    try {
      o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    } catch {
      o.frequency.linearRampToValueAtTime(42, t + 0.12);
    }
    g.gain.setValueAtTime(0.55, t);
    safeExpGain(g.gain, 0.0001, t + 0.22);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.24);
  } catch {
    /* ignore single-hit failures */
  }
}

function clapAt(ctx: AudioContext, t: number) {
  try {
    const len = Math.floor(ctx.sampleRate * 0.09);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.exp(-i / (ctx.sampleRate * 0.025));
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1800;
    bp.Q.value = 0.9;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 700;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.42, t);
    safeExpGain(g.gain, 0.0001, t + 0.1);
    src.connect(hp);
    hp.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(t);
  } catch {
    /* ignore */
  }
}

function countClick(ctx: AudioContext, t: number, accent: boolean) {
  try {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "square";
    o.frequency.value = accent ? 1100 : 780;
    g.gain.setValueAtTime(accent ? 0.08 : 0.045, t);
    safeExpGain(g.gain, 0.0001, t + 0.04);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.045);
  } catch {
    /* ignore */
  }
}

/**
 * Genuine inhale: longer noise whoosh + low “chest” tone so you feel the breath.
 * Full = big gasp space, quick = short sniff, optional = soft air.
 */
function breathCue(
  ctx: AudioContext,
  t: number,
  kind: "full" | "quick" | "optional",
) {
  const dur = kind === "full" ? 0.42 : kind === "quick" ? 0.22 : 0.14;
  const amp = kind === "full" ? 0.55 : kind === "quick" ? 0.38 : 0.18;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const x = i / len;
    // Inhale envelope: rise then taper (sounds like drawing air)
    const env = Math.pow(Math.sin(x * Math.PI * 0.92), 0.7) * (0.4 + 0.6 * x);
    data[i] = (Math.random() * 2 - 1) * env;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;

  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(kind === "full" ? 600 : 1100, t);
  bp.frequency.linearRampToValueAtTime(kind === "full" ? 1400 : 2200, t + dur);
  bp.Q.value = 0.55;

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  safeExpGain(g.gain, amp, t + 0.04);
  safeExpGain(g.gain, 0.0001, t + dur);

  src.connect(bp);
  bp.connect(g);
  g.connect(ctx.destination);
  src.start(t);

  // Soft “cue chirp” so breath moments are unmistakable
  if (kind !== "optional") {
    const o = ctx.createOscillator();
    const og = ctx.createGain();
    o.type = "sine";
    o.frequency.value = kind === "full" ? 520 : 740;
    og.gain.setValueAtTime(0.0001, t);
    safeExpGain(og.gain, 0.12, t + 0.02);
    safeExpGain(og.gain, 0.0001, t + 0.08);
    o.connect(og);
    og.connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.09);
    if (kind === "full") {
      // Second chirp = “full breath”
      const o2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      o2.type = "sine";
      o2.frequency.value = 390;
      g2.gain.setValueAtTime(0.0001, t + 0.1);
      safeExpGain(g2.gain, 0.1, t + 0.12);
      safeExpGain(g2.gain, 0.0001, t + 0.2);
      o2.connect(g2);
      g2.connect(ctx.destination);
      o2.start(t + 0.1);
      o2.stop(t + 0.22);
    }
  }
}

/**
 * Mouth murmur syllable. Emphasis styles change attack / length / pitch
 * so you hear HOW to land the word.
 */
function murmurSyllable(
  ctx: AudioContext,
  t: number,
  opts: {
    emphasis?: boolean;
    style?: EmphasisStyle;
    durSec: number;
    pitchHz: number;
  },
) {
  const style = opts.style || (opts.emphasis ? "strong" : undefined);
  let dur = Math.max(0.05, Math.min(0.55, opts.durSec));
  let peak = 0.14;
  let filterHz = 900;
  let pitch = opts.pitchHz;

  if (style === "punch") {
    dur = Math.min(dur, 0.14);
    peak = 0.38;
    filterHz = 1800;
    pitch *= 1.15;
  } else if (style === "stretch") {
    dur = Math.min(0.55, dur * 1.7);
    peak = 0.28;
    filterHz = 1100;
    pitch *= 0.92;
  } else if (style === "strong") {
    dur = Math.min(0.45, dur * 1.25);
    peak = 0.32;
    filterHz = 1500;
    pitch *= 1.08;
  } else if (style === "soft") {
    peak = 0.1;
    filterHz = 700;
    pitch *= 0.88;
  } else if (opts.emphasis) {
    peak = 0.26;
    filterHz = 1300;
  }

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, t);
  if (style === "punch") {
    safeExpGain(master.gain, peak, t + 0.006);
  } else {
    safeExpGain(master.gain, peak, t + 0.018);
  }
  safeExpGain(master.gain, 0.0001, t + dur);
  master.connect(ctx.destination);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = filterHz;
  filter.Q.value = style === "punch" ? 1.2 : 0.8;
  filter.connect(master);

  const o1 = ctx.createOscillator();
  o1.type = "sawtooth";
  o1.frequency.setValueAtTime(pitch, t);
  if (style === "stretch") {
    o1.frequency.linearRampToValueAtTime(pitch * 0.85, t + dur);
  } else if (style === "punch") {
    o1.frequency.exponentialRampToValueAtTime(pitch * 0.7, t + dur);
  }
  const g1 = ctx.createGain();
  g1.gain.value = 0.55;
  o1.connect(g1);
  g1.connect(filter);

  const o2 = ctx.createOscillator();
  o2.type = "triangle";
  o2.frequency.value = pitch * 2.05;
  const g2 = ctx.createGain();
  g2.gain.value = style === "soft" ? 0.12 : 0.28;
  o2.connect(g2);
  g2.connect(filter);

  o1.start(t);
  o2.start(t);
  o1.stop(t + dur + 0.02);
  o2.stop(t + dur + 0.02);

  // Emphasis “attack click” so landings are obvious over the kick-clap
  if (style === "punch" || style === "strong") {
    const click = ctx.createOscillator();
    const cg = ctx.createGain();
    click.type = "square";
    click.frequency.value = style === "punch" ? 1600 : 1200;
    cg.gain.setValueAtTime(0.12, t);
    safeExpGain(cg.gain, 0.0001, t + 0.03);
    click.connect(cg);
    cg.connect(ctx.destination);
    click.start(t);
    click.stop(t + 0.035);
  }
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

function scheduleKickClapBar(
  ctx: AudioContext,
  barStart: number,
  beatSec: number,
) {
  // 1 kick, 2 clap, 3 kick, 4 clap
  kickAt(ctx, barStart);
  clapAt(ctx, barStart + beatSec);
  kickAt(ctx, barStart + beatSec * 2);
  clapAt(ctx, barStart + beatSec * 3);
}

/**
 * Count-in + kick–clap bars + beat-locked murmur hits.
 */
export async function playMurmurGuide(opts: {
  bpm: number;
  words: TimedGuideWord[];
  /** @deprecated use groove — kept for callers */
  metronome?: boolean;
  /** Kick–clap pocket under the murmur (default true) */
  groove?: boolean;
  bars?: number;
  onEvent?: GuideListener;
}): Promise<void> {
  stopGuide();
  const ac = new AbortController();
  activeAbort = ac;
  const { bpm, words, bars = 1, onEvent } = opts;
  const groove = opts.groove !== false;
  const beatSec = 60 / Math.max(40, bpm);
  const barSec = beatSec * 4;

  const ctx = await getAudioContext();
  try {
    const t0 = ctx.currentTime + 0.08;

    // Count-in: hi clicks, then into the pocket
    for (let i = 0; i < 4; i++) {
      const t = t0 + i * beatSec;
      countClick(ctx, t, i === 0);
      // Preview the groove under count-in so ear locks early
      if (i === 0 || i === 2) kickAt(ctx, t);
      else clapAt(ctx, t);
      schedule(ac.signal, (t - ctx.currentTime) * 1000, () =>
        onEvent?.({ kind: "countin", beat: i + 1 }),
      );
    }

    const barStart = t0 + 4 * beatSec;

    for (let bar = 0; bar < bars; bar++) {
      const thisBar = barStart + bar * barSec;

      if (groove) {
        scheduleKickClapBar(ctx, thisBar, beatSec);
        for (let i = 0; i < 4; i++) {
          const t = thisBar + i * beatSec;
          schedule(ac.signal, (t - ctx.currentTime) * 1000, () =>
            onEvent?.({ kind: "beat", beat: i + 1 }),
          );
        }
      }

      words.forEach((w, i) => {
        const at = thisBar + w.atSec;
        if (w.breathBefore) {
          const lead = w.breathBefore === "full" ? 0.4 : w.breathBefore === "quick" ? 0.22 : 0.12;
          const bt = Math.max(thisBar, at - lead);
          breathCue(ctx, bt, w.breathBefore);
          schedule(ac.signal, (bt - ctx.currentTime) * 1000, () =>
            onEvent?.({
              kind: "breath",
              breath: w.breathBefore,
              wordIndex: i,
            }),
          );
        }

        const nextAt = words[i + 1]?.atSec ?? w.atSec + beatSec * 0.5;
        const gap = Math.max(0.07, nextAt - w.atSec);
        const style = w.emphasisStyle || (w.emphasis ? "strong" : undefined);
        const dur =
          w.durSec ??
          Math.min(
            style === "stretch" ? 0.5 : 0.34,
            gap * (style === "stretch" ? 1.1 : style === "punch" ? 0.55 : 0.8),
          );
        const pitch = style === "soft" ? 110 : style === "punch" ? 175 : 130 + (i % 3) * 8;

        murmurSyllable(ctx, at, {
          emphasis: w.emphasis,
          style,
          durSec: dur,
          pitchHz: pitch,
        });

        schedule(ac.signal, (at - ctx.currentTime) * 1000, () =>
          onEvent?.({
            kind: "word",
            wordIndex: i,
            word: w.word,
            emphasisStyle: style,
          }),
        );
      });
    }

    if (!words.length) {
      // Still play groove so the pocket is audible even with empty lyrics
      await wait(ac.signal, Math.max(0, (barStart + bars * barSec - ctx.currentTime) * 1000));
    } else {
      const endAt = barStart + bars * barSec + 0.2;
      await wait(ac.signal, Math.max(0, (endAt - ctx.currentTime) * 1000));
    }
    if (!ac.signal.aborted) onEvent?.({ kind: "done" });
  } catch (err) {
    console.error("[RapGenius guide]", err);
    throw err instanceof Error
      ? err
      : new Error("Audio guide failed — tap again (browser may need a gesture)");
  } finally {
    if (activeAbort === ac) activeAbort = null;
  }
}

/**
 * Place words on an exact 16th (or triplet) grid according to flow mode.
 */
export function timedWordsFromPlacement(
  placement: {
    word: string;
    beat: 1 | 2 | 3 | 4;
    emphasis: boolean;
    pauseAfter: boolean;
    syllables?: number;
    emphasisStyle?: EmphasisStyle;
  }[],
  bpm: number,
  mode?: string,
): TimedGuideWord[] {
  const beatSec = 60 / Math.max(40, bpm);
  const n = placement.length;
  if (!n) return [];

  const times: number[] = new Array(n).fill(0);

  if (mode === "doubletime") {
    const slot = (beatSec * 2) / n;
    for (let i = 0; i < n; i++) times[i] = i * slot;
  } else if (mode === "triplet") {
    const trip = beatSec / 3;
    for (let i = 0; i < n; i++) {
      times[i] = Math.min(beatSec * 4 - trip, i * trip);
    }
  } else if (mode === "laidback") {
    const sixteenth = beatSec / 4;
    for (let i = 0; i < n; i++) {
      const base = (i / n) * beatSec * 4;
      times[i] = Math.min(beatSec * 4 - sixteenth, base + (i === 0 ? 0 : sixteenth));
    }
  } else if (mode === "aggressive") {
    const half = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) {
      if (i < half) {
        times[i] = (i / half) * beatSec * 0.85;
      } else {
        const j = i - half;
        const rest = n - half;
        times[i] = beatSec * 2 + (j / Math.max(1, rest)) * beatSec * 0.85;
      }
    }
  } else if (mode === "rhythmic") {
    for (let i = 0; i < n; i++) {
      const t = i / Math.max(1, n - 1);
      times[i] = t * beatSec * 3.15;
    }
  } else {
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

  let push = 0;
  const out: TimedGuideWord[] = [];
  for (let i = 0; i < n; i++) {
    const p = placement[i];
    const atSec = times[i] + push;
    const nextBase = i + 1 < n ? times[i + 1] + push : atSec + beatSec * 0.4;
    const gap = Math.max(0.07, nextBase - atSec);
    const style =
      p.emphasisStyle ||
      (p.emphasis
        ? i === n - 1
          ? "stretch"
          : "strong"
        : undefined);
    out.push({
      word: p.word,
      atSec,
      emphasis: p.emphasis,
      emphasisStyle: style,
      durSec: Math.min(
        style === "stretch" ? 0.5 : 0.34,
        gap * (style === "stretch" ? 1.05 : style === "punch" ? 0.5 : 0.75),
      ),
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

  let reserved = 0;
  for (const kind of breathBefore.values()) {
    reserved += kind === "full" ? 0.42 : kind === "quick" ? 0.22 : 0.12;
  }
  const usable = Math.max(barSec * 0.45, barSec - reserved - 0.08);
  const step = usable / Math.max(1, words.length);
  const out: TimedGuideWord[] = [];
  let cursor = 0;
  words.forEach((word, i) => {
    const br = breathBefore.get(i);
    if (br) {
      cursor += br === "full" ? 0.42 : br === "quick" ? 0.22 : 0.12;
    }
    out.push({
      word,
      atSec: Math.min(cursor, barSec - 0.05),
      emphasis: i === words.length - 1,
      emphasisStyle: i === words.length - 1 ? "stretch" : undefined,
      durSec: Math.min(0.32, step * 0.8),
      breathBefore: br,
    });
    cursor += step;
  });
  return out;
}
