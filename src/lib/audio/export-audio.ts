/** Convert a recorded take blob to WAV or MP3 and write via Save As / download. */

export type ExportFormat = "wav" | "mp3";

export function exportMime(format: ExportFormat) {
  return format === "wav" ? "audio/wav" : "audio/mpeg";
}

export function exportExt(format: ExportFormat) {
  return format;
}

function floatTo16BitPCM(input: Float32Array): Int16Array {
  const out = new Int16Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out;
}

function interleave(channels: Float32Array[]): Float32Array {
  if (channels.length === 1) return channels[0];
  const len = channels[0].length;
  const out = new Float32Array(len * channels.length);
  let o = 0;
  for (let i = 0; i < len; i++) {
    for (const ch of channels) out[o++] = ch[i] ?? 0;
  }
  return out;
}

function mixToMono(channels: Float32Array[]): Float32Array {
  if (channels.length === 1) return channels[0];
  const len = channels[0].length;
  const out = new Float32Array(len);
  const n = channels.length;
  for (let i = 0; i < len; i++) {
    let s = 0;
    for (const ch of channels) s += ch[i] ?? 0;
    out[i] = s / n;
  }
  return out;
}

async function decodeToAudioBuffer(blob: Blob): Promise<AudioBuffer> {
  const ctx = new AudioContext();
  try {
    const ab = await blob.arrayBuffer();
    return await ctx.decodeAudioData(ab.slice(0));
  } finally {
    await ctx.close();
  }
}

export function encodeWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }
  const interleaved = interleave(channels);
  const pcm = floatTo16BitPCM(interleaved);
  const dataSize = pcm.length * 2;
  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);
  const pcmCopy = new ArrayBuffer(pcm.byteLength);
  new Uint8Array(pcmCopy).set(
    new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength),
  );
  return new Blob([header, pcmCopy], { type: "audio/wav" });
}

export async function encodeMp3Blob(buffer: AudioBuffer): Promise<Blob> {
  // lamejs is CJS; load only in the browser
  const mod = await import("lamejs");
  const Mp3Encoder = mod.Mp3Encoder || mod.default?.Mp3Encoder;
  if (!Mp3Encoder) throw new Error("MP3 encoder unavailable");

  const sampleRate = buffer.sampleRate;
  const mono = mixToMono(
    Array.from({ length: buffer.numberOfChannels }, (_, c) =>
      buffer.getChannelData(c),
    ),
  );
  const samples = floatTo16BitPCM(mono);
  const encoder = new Mp3Encoder(1, sampleRate, 128);
  const block = 1152;
  const parts: ArrayBuffer[] = [];
  const pushEnc = (buf: ArrayLike<number> & { length: number }) => {
    if (!buf.length) return;
    const copy = new ArrayBuffer(buf.length);
    new Uint8Array(copy).set(buf as ArrayLike<number> as Uint8Array);
    parts.push(copy);
  };
  for (let i = 0; i < samples.length; i += block) {
    const chunk = samples.subarray(i, i + block);
    pushEnc(encoder.encodeBuffer(chunk));
  }
  pushEnc(encoder.flush());
  return new Blob(parts, { type: "audio/mpeg" });
}

export async function convertTakeBlob(
  source: Blob,
  format: ExportFormat,
): Promise<Blob> {
  const buffer = await decodeToAudioBuffer(source);
  if (format === "wav") return encodeWavBlob(buffer);
  return encodeMp3Blob(buffer);
}

function safeFileBase(name: string) {
  return name.replace(/[^\w\-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "") || "take";
}

/** Save with a native “Save as” picker when the browser supports it. */
export async function saveAudioAs(opts: {
  blob: Blob;
  fileName: string;
  format: ExportFormat;
}): Promise<"saved" | "downloaded"> {
  const suggested = `${safeFileBase(opts.fileName)}.${exportExt(opts.format)}`;
  const mime = exportMime(opts.format);
  const converted = await convertTakeBlob(opts.blob, opts.format);

  const picker = (
    window as Window & {
      showSaveFilePicker?: (o: {
        suggestedName?: string;
        types?: { description: string; accept: Record<string, string[]> }[];
      }) => Promise<FileSystemFileHandle>;
    }
  ).showSaveFilePicker;

  if (typeof picker === "function") {
    try {
      const handle = await picker({
        suggestedName: suggested,
        types: [
          {
            description: opts.format === "wav" ? "WAV audio" : "MP3 audio",
            accept: {
              [mime]: [`.${exportExt(opts.format)}`],
            },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(converted);
      await writable.close();
      return "saved";
    } catch (err) {
      // User cancelled — don't fall back to forced download
      if (err instanceof DOMException && err.name === "AbortError") throw err;
      // Unsupported / permission — fall through to download
    }
  }

  const url = URL.createObjectURL(converted);
  const a = document.createElement("a");
  a.href = url;
  a.download = suggested;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return "downloaded";
}
