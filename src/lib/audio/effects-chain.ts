/** Local Web Audio FX presets for vocal monitoring / bounce. */

export type EffectsPresetId =
  | "clean"
  | "warm"
  | "aggressive"
  | "wide-doubles"
  | "adlib-space";

export const EFFECTS_PRESET_IDS: EffectsPresetId[] = [
  "clean",
  "warm",
  "aggressive",
  "wide-doubles",
  "adlib-space",
];

export type EffectsChain = {
  input: AudioNode;
  output: AudioNode;
  dispose: () => void;
};

function isPreset(id: string): id is EffectsPresetId {
  return (EFFECTS_PRESET_IDS as string[]).includes(id);
}

/** Tiny synthetic impulse for cheap plate-ish reverb (no IR file). */
function makeImpulse(
  ctx: AudioContext | BaseAudioContext,
  seconds: number,
  decay: number,
): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(rate * seconds));
  const buf = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const t = i / length;
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay);
    }
  }
  return buf;
}

/**
 * Build a small FX graph for the given preset.
 * Differences are intentionally audible (EQ / compression / space / width).
 */
export function createEffectsChain(
  ctx: AudioContext,
  preset: string,
): EffectsChain {
  const id: EffectsPresetId = isPreset(preset) ? preset : "clean";
  const input = ctx.createGain();
  input.gain.value = 1;
  const output = ctx.createGain();
  output.gain.value = 1;

  const nodes: AudioNode[] = [input, output];
  const disconnectAll = () => {
    for (const n of nodes) {
      try {
        n.disconnect();
      } catch {
        /* already disconnected */
      }
    }
  };

  const low = ctx.createBiquadFilter();
  low.type = "lowshelf";
  const mid = ctx.createBiquadFilter();
  mid.type = "peaking";
  mid.Q.value = 1;
  const high = ctx.createBiquadFilter();
  high.type = "highshelf";
  const comp = ctx.createDynamicsCompressor();
  const wetGain = ctx.createGain();
  const dryGain = ctx.createGain();
  nodes.push(low, mid, high, comp, wetGain, dryGain);

  // Defaults — clean / transparent
  low.frequency.value = 120;
  low.gain.value = 0;
  mid.frequency.value = 1200;
  mid.gain.value = 0;
  high.frequency.value = 6500;
  high.gain.value = 0;
  comp.threshold.value = -18;
  comp.knee.value = 12;
  comp.ratio.value = 2;
  comp.attack.value = 0.02;
  comp.release.value = 0.2;
  dryGain.gain.value = 1;
  wetGain.gain.value = 0;

  let delay: DelayNode | null = null;
  let feedback: GainNode | null = null;
  let convolver: ConvolverNode | null = null;
  let widthDelay: DelayNode | null = null;
  let merger: ChannelMergerNode | null = null;
  let splitter: ChannelSplitterNode | null = null;

  switch (id) {
    case "clean":
      low.gain.value = -1;
      high.gain.value = 1;
      mid.gain.value = 0.5;
      mid.frequency.value = 2500;
      comp.threshold.value = -14;
      comp.ratio.value = 1.8;
      dryGain.gain.value = 1;
      wetGain.gain.value = 0.05;
      break;
    case "warm":
      low.frequency.value = 180;
      low.gain.value = 4;
      mid.frequency.value = 800;
      mid.gain.value = 1.5;
      high.frequency.value = 8000;
      high.gain.value = -2;
      comp.threshold.value = -20;
      comp.ratio.value = 3;
      comp.attack.value = 0.03;
      dryGain.gain.value = 0.92;
      wetGain.gain.value = 0.18;
      break;
    case "aggressive":
      low.frequency.value = 90;
      low.gain.value = -3;
      mid.frequency.value = 2800;
      mid.gain.value = 5;
      mid.Q.value = 1.4;
      high.frequency.value = 7000;
      high.gain.value = 4;
      comp.threshold.value = -28;
      comp.knee.value = 4;
      comp.ratio.value = 8;
      comp.attack.value = 0.003;
      comp.release.value = 0.12;
      dryGain.gain.value = 1;
      wetGain.gain.value = 0.08;
      break;
    case "wide-doubles":
      low.gain.value = 1;
      mid.frequency.value = 1500;
      mid.gain.value = 2;
      high.gain.value = 2;
      comp.threshold.value = -22;
      comp.ratio.value = 3.5;
      dryGain.gain.value = 0.85;
      wetGain.gain.value = 0.22;
      break;
    case "adlib-space":
      low.gain.value = -2;
      mid.frequency.value = 2200;
      mid.gain.value = 1;
      high.gain.value = 3;
      high.frequency.value = 9000;
      comp.threshold.value = -16;
      comp.ratio.value = 2.5;
      dryGain.gain.value = 0.7;
      wetGain.gain.value = 0.45;
      break;
  }

  // Core EQ → compressor
  input.connect(low);
  low.connect(mid);
  mid.connect(high);
  high.connect(comp);

  // Dry path
  comp.connect(dryGain);
  dryGain.connect(output);

  // Space: delay+feedback and/or convolver, mixed via wetGain
  delay = ctx.createDelay(1.0);
  feedback = ctx.createGain();
  nodes.push(delay, feedback);

  if (id === "adlib-space") {
    delay.delayTime.value = 0.18;
    feedback.gain.value = 0.35;
    convolver = ctx.createConvolver();
    convolver.buffer = makeImpulse(ctx, 1.4, 2.4);
    nodes.push(convolver);
    comp.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wetGain);
    comp.connect(convolver);
    convolver.connect(wetGain);
  } else if (id === "warm") {
    delay.delayTime.value = 0.09;
    feedback.gain.value = 0.18;
    convolver = ctx.createConvolver();
    convolver.buffer = makeImpulse(ctx, 0.7, 3.2);
    nodes.push(convolver);
    comp.connect(convolver);
    convolver.connect(wetGain);
    comp.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wetGain);
  } else if (id === "wide-doubles") {
    // Haas-ish width: short delay on one side via stereo merge.
    // Skip the shared dryGain→output path for this preset (avoid double dry).
    dryGain.disconnect();
    delay.delayTime.value = 0.022;
    feedback.gain.value = 0.05;
    widthDelay = delay;
    splitter = ctx.createChannelSplitter(2);
    merger = ctx.createChannelMerger(2);
    const leftGain = ctx.createGain();
    const rightGain = ctx.createGain();
    leftGain.gain.value = 0.9;
    rightGain.gain.value = 0.85;
    nodes.push(splitter, merger, leftGain, rightGain);

    comp.connect(splitter);
    splitter.connect(leftGain, 0);
    leftGain.connect(merger, 0, 0);
    // Right: delayed copy of channel 0 (works for mono sources too)
    splitter.connect(widthDelay, 0);
    widthDelay.connect(rightGain);
    rightGain.connect(merger, 0, 1);
    widthDelay.connect(wetGain);
    merger.connect(output);
  } else {
    delay.delayTime.value = 0.05;
    feedback.gain.value = 0.08;
    comp.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wetGain);
  }

  wetGain.connect(output);

  return {
    input,
    output,
    dispose: disconnectAll,
  };
}
