/** Offline clip mixer with short crossfades (local-only). */

import { encodeWavBlob } from "@/lib/audio/export-audio";

export type MixableClip = {
  buffer: AudioBuffer;
  /** Timeline start (seconds) */
  startTime: number;
  /** Offset into source buffer (seconds) */
  offset: number;
  /** How long to play on the timeline (seconds) */
  duration: number;
  /** Optional linear gain (default 1) */
  gain?: number;
};

const CROSSFADE_SEC = 0.008;

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

/**
 * Mix scheduled clips onto a mono/stereo timeline AudioBuffer.
 * Applies ~8ms equal-power-ish linear fades at clip edges when they
 * abut or overlap so joins don't click.
 */
export async function mixClipsToBuffer(
  clips: MixableClip[],
  sampleRate: number,
): Promise<AudioBuffer> {
  const rate = Math.max(8000, sampleRate || 44100);
  if (!clips.length) {
    const empty = new AudioBuffer({
      length: Math.max(1, Math.floor(rate * 0.05)),
      numberOfChannels: 1,
      sampleRate: rate,
    });
    return empty;
  }

  let endSec = 0;
  let maxCh = 1;
  for (const c of clips) {
    endSec = Math.max(endSec, c.startTime + Math.max(0, c.duration));
    maxCh = Math.max(maxCh, c.buffer.numberOfChannels);
  }
  const length = Math.max(1, Math.ceil(endSec * rate) + 1);
  const channels = Math.min(2, Math.max(1, maxCh));
  const out = new AudioBuffer({
    length,
    numberOfChannels: channels,
    sampleRate: rate,
  });
  const dest: Float32Array[] = [];
  for (let ch = 0; ch < channels; ch++) dest.push(out.getChannelData(ch));

  const fadeSamples = Math.max(1, Math.floor(CROSSFADE_SEC * rate));

  for (const clip of clips) {
    const gain = clip.gain ?? 1;
    if (gain === 0 || clip.duration <= 0) continue;

    const srcOffset = Math.max(0, clip.offset);
    const srcStart = Math.floor(srcOffset * clip.buffer.sampleRate);
    const playSamples = Math.floor(clip.duration * rate);
    const destStart = Math.floor(Math.max(0, clip.startTime) * rate);
    const srcChannels = clip.buffer.numberOfChannels;
    const fadeIn = Math.min(fadeSamples, Math.floor(playSamples / 2));
    const fadeOut = fadeIn;

    for (let i = 0; i < playSamples; i++) {
      const di = destStart + i;
      if (di < 0 || di >= length) continue;

      // Map destination sample to source sample (resample by ratio)
      const srcPos =
        srcStart +
        Math.floor(i * (clip.buffer.sampleRate / rate));
      if (srcPos < 0 || srcPos >= clip.buffer.length) continue;

      let env = 1;
      if (i < fadeIn) env = i / fadeIn;
      else if (i >= playSamples - fadeOut) {
        env = (playSamples - 1 - i) / fadeOut;
      }
      env = clamp(env, 0, 1) * gain;

      for (let ch = 0; ch < channels; ch++) {
        const srcCh = Math.min(ch, srcChannels - 1);
        const s = clip.buffer.getChannelData(srcCh)[srcPos] ?? 0;
        dest[ch][di] += s * env;
      }
    }
  }

  // Soft peak normalize if we clipped hard
  let peak = 0;
  for (const ch of dest) {
    for (let i = 0; i < ch.length; i++) peak = Math.max(peak, Math.abs(ch[i]));
  }
  if (peak > 1.0) {
    const scale = 0.98 / peak;
    for (const ch of dest) {
      for (let i = 0; i < ch.length; i++) ch[i] *= scale;
    }
  }

  return out;
}

export function exportMixedWav(buffer: AudioBuffer): Blob {
  return encodeWavBlob(buffer);
}
