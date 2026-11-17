/** Local .rgs project archive export / import (JSON + base64 media). */

export const RGS_VERSION = 1 as const;

export type RgsBeatPayload = {
  fileName: string;
  mime: string;
  base64: string;
};

export type RgsTakePayload = {
  id: string;
  name: string;
  mime: string;
  base64: string;
  durationSec: number;
  createdAt: number;
};

export type RgsProjectArchive = {
  version: typeof RGS_VERSION;
  exportedAt: number;
  project: {
    id?: string;
    name: string;
    notes?: string;
    updatedAt?: number;
  };
  lyrics: string;
  styleId: string;
  bpmOverride: number | null;
  beat?: RgsBeatPayload | null;
  takes: RgsTakePayload[];
};

export type ExportProjectArchiveOpts = {
  project: {
    id?: string;
    name: string;
    notes?: string;
    updatedAt?: number;
  };
  lyrics: string;
  styleId?: string;
  bpmOverride?: number | null;
  beat?: {
    fileName: string;
    mime?: string;
    data: Blob | ArrayBuffer | Uint8Array;
  } | null;
  takes?: {
    id: string;
    name: string;
    mime?: string;
    durationSec: number;
    createdAt: number;
    data: Blob | ArrayBuffer | Uint8Array;
  }[];
  /** MIME for the downloadable Blob */
  mimeType?: string;
};

/** Keep chunks small — spreading >~16k args into fromCharCode can blow the stack. */
const CHUNK = 0x2000;

/** Encode binary to base64 without stack overflow on large files. */
export function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += CHUNK) {
    const end = Math.min(i + CHUNK, bytes.length);
    for (let j = i; j < end; j++) {
      binary += String.fromCharCode(bytes[j]);
    }
  }
  return btoa(binary);
}

export function base64ToUint8(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

async function toUint8(
  data: Blob | ArrayBuffer | Uint8Array,
): Promise<Uint8Array> {
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  const ab = await data.arrayBuffer();
  return new Uint8Array(ab);
}

export async function exportProjectArchive(
  opts: ExportProjectArchiveOpts,
): Promise<Blob> {
  let beat: RgsBeatPayload | null = null;
  if (opts.beat) {
    const bytes = await toUint8(opts.beat.data);
    beat = {
      fileName: opts.beat.fileName,
      mime: opts.beat.mime || "audio/wav",
      base64: uint8ToBase64(bytes),
    };
  }

  const takes: RgsTakePayload[] = [];
  for (const t of opts.takes || []) {
    const bytes = await toUint8(t.data);
    takes.push({
      id: t.id,
      name: t.name,
      mime: t.mime || "audio/webm",
      base64: uint8ToBase64(bytes),
      durationSec: t.durationSec,
      createdAt: t.createdAt,
    });
  }

  const archive: RgsProjectArchive = {
    version: RGS_VERSION,
    exportedAt: Date.now(),
    project: {
      id: opts.project.id,
      name: opts.project.name || "Untitled",
      notes: opts.project.notes,
      updatedAt: opts.project.updatedAt,
    },
    lyrics: opts.lyrics ?? "",
    styleId: opts.styleId || "auto",
    bpmOverride: opts.bpmOverride ?? null,
    beat,
    takes,
  };

  const mime =
    opts.mimeType ||
    "application/x-rapgenius-project";
  return new Blob([JSON.stringify(archive)], { type: mime });
}

function asArchive(raw: unknown): RgsProjectArchive {
  if (!raw || typeof raw !== "object") {
    throw new Error("Invalid .rgs archive");
  }
  const obj = raw as Record<string, unknown>;
  if (obj.version !== 1) {
    throw new Error(`Unsupported .rgs version: ${String(obj.version)}`);
  }
  const project = (obj.project || {}) as Record<string, unknown>;
  const takesRaw = Array.isArray(obj.takes) ? obj.takes : [];
  const takes: RgsTakePayload[] = takesRaw.map((t, i) => {
    const row = (t || {}) as Record<string, unknown>;
    return {
      id: String(row.id || `take-${i}`),
      name: String(row.name || `Take ${i + 1}`),
      mime: String(row.mime || "audio/webm"),
      base64: String(row.base64 || ""),
      durationSec: Number(row.durationSec) || 0,
      createdAt: Number(row.createdAt) || Date.now(),
    };
  });

  let beat: RgsBeatPayload | null = null;
  if (obj.beat && typeof obj.beat === "object") {
    const b = obj.beat as Record<string, unknown>;
    if (b.base64) {
      beat = {
        fileName: String(b.fileName || "beat"),
        mime: String(b.mime || "audio/wav"),
        base64: String(b.base64),
      };
    }
  }

  return {
    version: 1,
    exportedAt: Number(obj.exportedAt) || Date.now(),
    project: {
      id: project.id != null ? String(project.id) : undefined,
      name: String(project.name || "Untitled"),
      notes: project.notes != null ? String(project.notes) : undefined,
      updatedAt:
        project.updatedAt != null ? Number(project.updatedAt) : undefined,
    },
    lyrics: String(obj.lyrics ?? ""),
    styleId: String(obj.styleId || "auto"),
    bpmOverride:
      obj.bpmOverride == null || obj.bpmOverride === ""
        ? null
        : Number(obj.bpmOverride),
    beat,
    takes,
  };
}

export async function importProjectArchive(
  file: File,
): Promise<RgsProjectArchive> {
  const text = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("Read failed"));
    reader.readAsText(file);
  });

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Archive is not valid JSON");
  }
  return asArchive(parsed);
}

/** Decode a take/beat base64 payload back into a Blob. */
export function rgsPayloadToBlob(payload: {
  mime: string;
  base64: string;
}): Blob {
  const bytes = base64ToUint8(payload.base64);
  // Copy into a fresh ArrayBuffer so Blob gets a clean BufferSource
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return new Blob([copy], { type: payload.mime || "application/octet-stream" });
}
