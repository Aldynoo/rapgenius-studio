/**
 * Timed murmur / speech guide synced to a beat grid.
 * Uses Web Audio clicks + SpeechSynthesis word schedule (not artist voice clone).
 */

export type TimedGuideWord = {
  word: string;
  /** Absolute time from guide bar start (after count-in), seconds */
  atSec: number;
  emphasis?: boolean;
  /** Optional breath before this word */
  breathBefore?: "full" | "quick" | "optional";
};

export type GuideListener = (ev: {
  kind: "countin" | "breath" | "word" | "done";
  beat?: number;
  wordIndex?: number;
  word?: string;
  breath?: string;
}) => void;

let activeAbort: AbortController | null = null;

export function stopGuide() {
  activeAbort?.abort();
  activeAbort = null;
  if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

function clickAt(
  ctx: AudioContext,
  t: number,
  accent: boolean,
) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = "square";
  o.frequency.value = accent ? 980 : 640;
  g.gain.value = accent ? 0.07 : 0.04;
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  o.connect(g);
  g.connect(ctx.destination);
  o.start(t);
  o.stop(t + 0.055);
}

/** Soft inhale-ish noise for breath cues */
function breathNoise(ctx: AudioContext, t: number, kind: "full" | "quick" | "optional") {
  const dur = kind === "full" ? 0.28 : kind === "quick" ? 0.14 : 0.08;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const env = Math.sin((i / len) * Math.PI);
    data[i] = (Math.random() * 2 - 1) * env * (kind === "optional" ? 0.04 : 0.09);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = kind === "full" ? 900 : 1400;
  filter.Q.value = 0.7;
  const g = ctx.createGain();
  g.gain.value = 1;
  src.connect(filter);
  filter.connect(g);
  g.connect(ctx.destination);
  src.start(t);
}

function pickVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices();
  const prefer =
    voices.find((v) => /en(-|_)US/i.test(v.lang) && /male|david|mark|guy/i.test(v.name)) ||
    voices.find((v) => /^en/i.test(v.lang)) ||
    voices[0];
  return prefer || null;
}

function speakWord(
  word: string,
  opts: { rate: number; pitch: number; volume: number },
): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      resolve();
      return;
    }
    const u = new SpeechSynthesisUtterance(word);
    const voice = pickVoice();
    if (voice) u.voice = voice;
    u.rate = opts.rate;
    u.pitch = opts.pitch;
    u.volume = opts.volume;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}

/**
 * Count-in (4 beats) then murmur each word at its scheduled time.
 * Words are spoken in a low “murmur” register so you hear placement, not a sung performance.
 */
export async function playMurmurGuide(opts: {
  bpm: number;
  words: TimedGuideWord[];
  /** Also play metronome under the bar */
  metronome?: boolean;
  onEvent?: GuideListener;
}): Promise<void> {
  stopGuide();
  const ac = new AbortController();
  activeAbort = ac;
  const { bpm, words, metronome = true, onEvent } = opts;
  const beatSec = 60 / bpm;

  // Warm voices
  if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.getVoices();
  }

  const ctx = new AudioContext();
  try {
    const t0 = ctx.currentTime + 0.06;
    // Count-in
    for (let i = 0; i < 4; i++) {
      clickAt(ctx, t0 + i * beatSec, i === 0);
      const delay = (t0 + i * beatSec - ctx.currentTime) * 1000;
      schedule(ac.signal, Math.max(0, delay), () =>
        onEvent?.({ kind: "countin", beat: i + 1 }),
      );
    }

    const barStartAudio = t0 + 4 * beatSec;
    const barStartPerf = performance.now() + (barStartAudio - ctx.currentTime) * 1000;

    if (metronome) {
      for (let i = 0; i < 4; i++) {
        clickAt(ctx, barStartAudio + i * beatSec, i === 0);
      }
    }

    // Pre-schedule breath noises on audio clock
    words.forEach((w) => {
      if (w.breathBefore) {
        const bt = barStartAudio + Math.max(0, w.atSec - (w.breathBefore === "full" ? 0.32 : 0.16));
        breathNoise(ctx, bt, w.breathBefore);
      }
    });

    // Wait until bar start
    await wait(ac.signal, Math.max(0, barStartPerf - performance.now()));
    if (ac.signal.aborted) return;

    for (let i = 0; i < words.length; i++) {
      if (ac.signal.aborted) return;
      const w = words[i];
      const target = barStartPerf + w.atSec * 1000;
      await wait(ac.signal, Math.max(0, target - performance.now()));
      if (ac.signal.aborted) return;

      if (w.breathBefore) {
        onEvent?.({ kind: "breath", breath: w.breathBefore, wordIndex: i });
      }

      onEvent?.({ kind: "word", wordIndex: i, word: w.word });

      const nextAt = words[i + 1]?.atSec ?? w.atSec + 0.45;
      const slot = Math.max(0.12, nextAt - w.atSec);
      // Murmur: lower pitch, rate squeezed into the slot
      const rate = Math.min(1.65, Math.max(0.75, 0.42 / Math.min(slot, 0.55)));
      const pitch = w.emphasis ? 0.85 : 0.65;
      const volume = w.emphasis ? 0.95 : 0.72;

      // Don't await full utterance if next word is soon — race with slot
      await Promise.race([
        speakWord(w.word, { rate, pitch, volume }),
        wait(ac.signal, slot * 1000 * 0.95),
      ]);
    }

    await wait(ac.signal, 200);
    onEvent?.({ kind: "done" });
  } finally {
    await ctx.close().catch(() => undefined);
    if (activeAbort === ac) activeAbort = null;
  }
}

function wait(signal: AbortSignal, ms: number) {
  return new Promise<void>((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const t = window.setTimeout(() => resolve(), ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(t);
        resolve();
      },
      { once: true },
    );
  });
}

function schedule(signal: AbortSignal, ms: number, fn: () => void) {
  const t = window.setTimeout(() => {
    if (!signal.aborted) fn();
  }, ms);
  signal.addEventListener("abort", () => clearTimeout(t), { once: true });
}

/** Build timed words from flow placement (one bar). */
export function timedWordsFromPlacement(
  placement: {
    word: string;
    beat: 1 | 2 | 3 | 4;
    emphasis: boolean;
    pauseAfter: boolean;
  }[],
  bpm: number,
  mode?: string,
): TimedGuideWord[] {
  const beatSec = 60 / bpm;
  const byBeat: typeof placement[] = [[], [], [], []];
  for (const p of placement) byBeat[p.beat - 1].push(p);

  const out: TimedGuideWord[] = [];
  let pauseBump = 0;
  for (let b = 0; b < 4; b++) {
    const group = byBeat[b];
    if (!group.length) continue;
    // Double-time packs early; leave 3–4 empty in timing
    const span =
      mode === "doubletime" ? beatSec * 0.9 : beatSec * 0.88;
    group.forEach((p, i) => {
      const atSec =
        b * beatSec +
        (i / Math.max(1, group.length)) * span +
        pauseBump;
      out.push({
        word: p.word,
        atSec,
        emphasis: p.emphasis,
      });
      if (p.pauseAfter) pauseBump += beatSec * 0.12;
    });
  }
  return out;
}

/** Build timed words for a lyric line with breath marks. */
export function timedWordsWithBreath(
  words: string[],
  bpm: number,
  breaths: { afterWordIndex: number; kind: "full" | "quick" | "optional" | "hard" }[],
): TimedGuideWord[] {
  const beatSec = 60 / bpm;
  const barSec = beatSec * 4;
  const usable = barSec * 0.9;
  const out: TimedGuideWord[] = [];
  const breathBefore = new Map<number, "full" | "quick" | "optional">();
  for (const b of breaths) {
    if (b.kind === "hard") continue;
    if (b.afterWordIndex === -1) {
      breathBefore.set(0, b.kind);
    } else {
      breathBefore.set(b.afterWordIndex + 1, b.kind);
    }
  }
  let cursor = breathBefore.has(0) ? (breathBefore.get(0) === "full" ? 0.35 : 0.18) : 0;
  const step = usable / Math.max(1, words.length);
  words.forEach((word, i) => {
    if (i > 0 && breathBefore.has(i)) {
      cursor += breathBefore.get(i) === "full" ? 0.28 : 0.14;
    }
    out.push({
      word,
      atSec: cursor,
      emphasis: i === words.length - 1,
      breathBefore: breathBefore.get(i),
    });
    cursor += step;
  });
  return out;
}
