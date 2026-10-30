/**
 * Deterministic BPM / beat-grid estimation from an AudioBuffer.
 * Uses onset-strength envelope + autocorrelation (not an LLM guess).
 */

export type BeatDetectResult = {
  bpm: number;
  confidence: number;
  beatTimes: number[];
  barTimes: number[];
  peaks: number[];
  durationSec: number;
  sampleRate: number;
};

function downsampleEnvelope(channel: Float32Array, sampleRate: number) {
  const hop = Math.max(1, Math.floor(sampleRate / 100)); // ~10ms
  const env = new Float32Array(Math.floor(channel.length / hop));
  for (let i = 0, j = 0; j < env.length; i += hop, j++) {
    let sum = 0;
    const end = Math.min(channel.length, i + hop);
    for (let k = i; k < end; k++) sum += Math.abs(channel[k]);
    env[j] = sum / (end - i);
  }
  // High-pass-ish: half-wave diff
  const onset = new Float32Array(env.length);
  for (let i = 1; i < env.length; i++) {
    const d = env[i] - env[i - 1];
    onset[i] = d > 0 ? d : 0;
  }
  return { onset, hop, envRate: sampleRate / hop };
}

function autocorrelate(onset: Float32Array, envRate: number) {
  // Search BPM 70–180
  const minLag = Math.floor((60 / 180) * envRate);
  const maxLag = Math.floor((60 / 70) * envRate);
  let bestLag = minLag;
  let bestScore = -Infinity;
  const scores: { bpm: number; score: number }[] = [];

  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0;
    let norm = 0;
    for (let i = 0; i + lag < onset.length; i++) {
      corr += onset[i] * onset[i + lag];
      norm += onset[i] * onset[i];
    }
    const score = norm > 0 ? corr / norm : 0;
    const bpm = 60 / (lag / envRate);
    scores.push({ bpm, score });
    if (score > bestScore) {
      bestScore = score;
      bestLag = lag;
    }
  }

  // Prefer peaks near common hip-hop tempos via simple reweight
  let chosen = { bpm: 60 / (bestLag / envRate), score: bestScore };
  for (const s of scores) {
    const w =
      s.score *
      (1 +
        0.15 *
          Math.exp(-Math.pow((s.bpm - 90) / 25, 2)) +
        0.1 * Math.exp(-Math.pow((s.bpm - 140) / 30, 2)));
    if (w > chosen.score) chosen = { bpm: s.bpm, score: w };
  }

  // Snap to half/double if clearly better neighborhood
  let bpm = chosen.bpm;
  if (bpm > 160) bpm /= 2;
  if (bpm < 70) bpm *= 2;
  bpm = Math.round(bpm);

  const confidence = Math.max(0.25, Math.min(0.95, chosen.score));
  return { bpm, confidence };
}

function buildPeaks(channel: Float32Array, buckets = 1800): number[] {
  const peaks: number[] = [];
  const size = Math.floor(channel.length / buckets) || 1;
  for (let i = 0; i < buckets; i++) {
    let max = 0;
    const start = i * size;
    const end = Math.min(channel.length, start + size);
    for (let j = start; j < end; j++) {
      const v = Math.abs(channel[j]);
      if (v > max) max = v;
    }
    peaks.push(max);
  }
  const peakMax = Math.max(...peaks, 0.0001);
  return peaks.map((p) => p / peakMax);
}

export function analyzeBeatBuffer(
  buffer: AudioBuffer,
  fileName: string,
): BeatDetectResult & { fileName: string } {
  const channel = buffer.getChannelData(0);
  const { onset, envRate } = downsampleEnvelope(channel, buffer.sampleRate);
  const { bpm, confidence } = autocorrelate(onset, envRate);
  const durationSec = buffer.duration;
  const beatInterval = 60 / bpm;
  const beatTimes: number[] = [];
  // Align first beat to a strong onset near start
  let offset = 0;
  const search = Math.min(onset.length, Math.floor(envRate * 2));
  let maxOnset = 0;
  for (let i = 0; i < search; i++) {
    if (onset[i] > maxOnset) {
      maxOnset = onset[i];
      offset = i / envRate;
    }
  }
  for (let t = offset; t < durationSec; t += beatInterval) {
    beatTimes.push(Number(t.toFixed(4)));
  }
  const barTimes = beatTimes.filter((_, i) => i % 4 === 0);
  const peaks = buildPeaks(channel);

  return {
    bpm,
    confidence,
    beatTimes,
    barTimes,
    peaks,
    durationSec,
    sampleRate: buffer.sampleRate,
    fileName,
  };
}

export async function decodeAudioFile(file: File): Promise<AudioBuffer> {
  const ctx = new AudioContext();
  const arr = await file.arrayBuffer();
  try {
    return await ctx.decodeAudioData(arr.slice(0));
  } finally {
    await ctx.close().catch(() => undefined);
  }
}
