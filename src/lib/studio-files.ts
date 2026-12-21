"use client";

import { decodeAudioFile, analyzeBeatBuffer } from "@/lib/audio/bpm";
import { clearAllTakeBlobs, saveTakeBlob } from "@/lib/audio/takes-db";
import { useEntitlements } from "@/lib/billing/entitlements";
import { useStudio, type BeatAnalysis, type RapProject, type StudioSection } from "@/lib/project-store";

const FOLDER_KEY = "rapgenius-save-folder";

export type StudioFile = {
  version: 1;
  savedAt: number;
  projects: RapProject[];
  activeProjectId: string | null;
  section: StudioSection;
  settings: {
    plan: "free" | "pro";
    licenseKey: string | null;
    activatedAt: number | null;
  };
  beat: {
    file: string;
    fileName: string;
    mime: string;
    analysis: BeatAnalysis;
  } | null;
  takes: {
    id: string;
    name: string;
    createdAt: number;
    durationSec: number;
    projectId: string | null;
    mime: string;
    file: string;
  }[];
};

export function savedFolder() {
  if (typeof localStorage === "undefined") return null;
  return localStorage.getItem(FOLDER_KEY);
}

function isDesktopPath(folder: string | null) {
  if (!folder) return false;
  return /^[a-zA-Z]:[\\/]/.test(folder) || folder.startsWith("\\\\") || folder.startsWith("/");
}

function cancelled(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError";
}

export function rememberFolder(folder: string | null) {
  if (!folder) localStorage.removeItem(FOLDER_KEY);
  else localStorage.setItem(FOLDER_KEY, folder);
}

function extFor(mime: string, name: string) {
  const fromName = name.split(".").pop()?.toLowerCase();
  if (fromName && fromName.length <= 4 && fromName !== name.toLowerCase()) return fromName;
  if (mime.includes("mpeg") || mime.includes("mp3")) return "mp3";
  if (mime.includes("wav")) return "wav";
  if (mime.includes("ogg")) return "ogg";
  if (mime.includes("mp4") || mime.includes("m4a")) return "m4a";
  return "webm";
}

async function bytesOf(blob: Blob) {
  return new Uint8Array(await blob.arrayBuffer());
}

export async function collectStudioFiles() {
  const studio = useStudio.getState();
  const settings = useEntitlements.getState();
  const files: Record<string, string | Uint8Array> = {};
  const snapshot: StudioFile = {
    version: 1,
    savedAt: Date.now(),
    projects: studio.projects,
    activeProjectId: studio.activeProjectId,
    section: studio.section,
    settings: {
      plan: settings.plan,
      licenseKey: settings.licenseKey,
      activatedAt: settings.activatedAt,
    },
    beat: null,
    takes: [],
  };

  if (studio.beatObjectUrl && studio.beatAnalysis) {
    const blob = await (await fetch(studio.beatObjectUrl)).blob();
    const mime = blob.type || "audio/wav";
    const file = `audio/beat.${extFor(mime, studio.beatAnalysis.fileName)}`;
    files[file] = await bytesOf(blob);
    snapshot.beat = {
      file,
      fileName: studio.beatAnalysis.fileName,
      mime,
      analysis: studio.beatAnalysis,
    };
  }

  for (const take of studio.takes) {
    const blob =
      (await studioTakesBlob(take.id)) ||
      (take.objectUrl ? await (await fetch(take.objectUrl)).blob() : null);
    if (!blob) continue;
    const mime = blob.type || "audio/webm";
    const file = `audio/takes/${take.id}.${extFor(mime, take.name)}`;
    files[file] = await bytesOf(blob);
    snapshot.takes.push({
      id: take.id,
      name: take.name,
      createdAt: take.createdAt,
      durationSec: take.durationSec,
      projectId: take.projectId,
      mime,
      file,
    });
  }

  files["studio.json"] = JSON.stringify(snapshot, null, 2);
  return files;
}

async function studioTakesBlob(id: string) {
  const { getTakeBlob } = await import("@/lib/project-store");
  return getTakeBlob(id);
}

function asBytes(value: string | Uint8Array) {
  if (value instanceof Uint8Array) return value;
  return new TextEncoder().encode(value);
}

async function pickBrowserFolder(mode: "read" | "readwrite") {
  const picker = (
    window as Window & {
      showDirectoryPicker?: (options: { mode: "read" | "readwrite" }) => Promise<FileSystemDirectoryHandle>;
    }
  ).showDirectoryPicker;
  if (!picker) {
    throw new Error("Choose a folder from the RapGenius Studio app.");
  }
  return picker({ mode });
}

async function writeBrowserFile(
  root: FileSystemDirectoryHandle,
  rel: string,
  data: string | Uint8Array,
) {
  const parts = rel.split("/").filter(Boolean);
  let dir = root;
  for (const part of parts.slice(0, -1)) {
    dir = await dir.getDirectoryHandle(part, { create: true });
  }
  const handle = await dir.getFileHandle(parts[parts.length - 1], { create: true });
  const writable = await handle.createWritable();
  const body = typeof data === "string" ? data : asBytes(data);
  await writable.write(body as BufferSource);
  await writable.close();
}

async function readBrowserFile(root: FileSystemDirectoryHandle, rel: string) {
  const parts = rel.split("/").filter(Boolean);
  let dir = root;
  for (const part of parts.slice(0, -1)) {
    dir = await dir.getDirectoryHandle(part);
  }
  const handle = await dir.getFileHandle(parts[parts.length - 1]);
  const file = await handle.getFile();
  return new Uint8Array(await file.arrayBuffer());
}

let browserFolder: FileSystemDirectoryHandle | null = null;

export async function saveStudio(chooseFolder: boolean) {
  const files = await collectStudioFiles();
  if (window.rapgenius) {
    const remembered = savedFolder();
    const folder = chooseFolder || !isDesktopPath(remembered) ? null : remembered;
    const saved = await window.rapgenius.saveStudio(folder, files);
    if (!saved) return null;
    rememberFolder(saved.folder);
    return saved.folder;
  }

  try {
    if (chooseFolder || !browserFolder) {
      browserFolder = await pickBrowserFolder("readwrite");
    }
    await browserFolder.removeEntry("audio", { recursive: true }).catch(() => undefined);
    for (const [rel, data] of Object.entries(files)) {
      await writeBrowserFile(browserFolder, rel, data);
    }
  } catch (error) {
    if (cancelled(error)) return null;
    throw error;
  }
  rememberFolder(`browser:${browserFolder.name}`);
  return `browser:${browserFolder.name}`;
}

export async function openStudio() {
  let folderLabel = "";
  let files: Record<string, string | Uint8Array>;
  if (window.rapgenius) {
    const opened = await window.rapgenius.openStudio();
    if (!opened) return null;
    folderLabel = opened.folder;
    files = opened.files;
  } else {
    try {
      browserFolder = await pickBrowserFolder("readwrite");
      const jsonBytes = await readBrowserFile(browserFolder, "studio.json");
      const json = new TextDecoder().decode(jsonBytes);
      const snapshot = JSON.parse(json) as StudioFile;
      files = { "studio.json": json };
      const wanted = [
        snapshot.beat?.file,
        ...snapshot.takes.map((take) => take.file),
      ].filter((file): file is string => Boolean(file));
      for (const rel of wanted) {
        files[rel] = await readBrowserFile(browserFolder, rel);
      }
      folderLabel = `browser:${browserFolder.name}`;
    } catch (error) {
      if (cancelled(error)) return null;
      if (error instanceof DOMException && error.name === "NotFoundError") {
        throw new Error("That folder has no RapGenius save (studio.json).");
      }
      throw error;
    }
  }

  const raw = files["studio.json"];
  const text = typeof raw === "string" ? raw : new TextDecoder().decode(asBytes(raw));
  const snapshot = JSON.parse(text) as StudioFile;
  if (snapshot.version !== 1) throw new Error("This save is from a newer studio.");
  await applyStudioFile(snapshot, files);
  rememberFolder(folderLabel);
  return folderLabel;
}

async function applyStudioFile(
  snapshot: StudioFile,
  files: Record<string, string | Uint8Array>,
) {
  const current = useStudio.getState();
  if (current.beatObjectUrl) URL.revokeObjectURL(current.beatObjectUrl);
  for (const take of current.takes) {
    if (take.objectUrl) URL.revokeObjectURL(take.objectUrl);
  }
  await clearAllTakeBlobs();
  useStudio.setState({
    projects: snapshot.projects || [],
    activeProjectId: snapshot.activeProjectId,
    section: snapshot.section || "projects",
    takes: [],
    beatBuffer: null,
    beatAnalysis: null,
    beatObjectUrl: null,
  });
  useEntitlements.setState({
    plan: snapshot.settings?.plan === "pro" ? "pro" : "free",
    licenseKey: snapshot.settings?.licenseKey ?? null,
    activatedAt: snapshot.settings?.activatedAt ?? null,
  });

  for (const take of snapshot.takes || []) {
    const data = files[take.file];
    if (!data || typeof data === "string") continue;
    const copy = new ArrayBuffer(data.byteLength);
    new Uint8Array(copy).set(data);
    const blob = new Blob([copy], { type: take.mime || "audio/webm" });
    await saveTakeBlob(take.id, blob, {
      name: take.name,
      projectId: take.projectId,
      createdAt: take.createdAt,
      mime: take.mime,
    });
  }
  await useStudio.getState().hydrateTakes();
  const durations = new Map((snapshot.takes || []).map((take) => [take.id, take.durationSec]));
  useStudio.setState({
    takes: useStudio.getState().takes.map((take) => ({
      ...take,
      durationSec: durations.get(take.id) ?? take.durationSec,
    })),
  });

  if (snapshot.beat) {
    const data = files[snapshot.beat.file];
    if (data && typeof data !== "string") {
      const copy = new ArrayBuffer(data.byteLength);
      new Uint8Array(copy).set(data);
      const blob = new Blob([copy], { type: snapshot.beat.mime || "audio/wav" });
      const file = new File([blob], snapshot.beat.fileName, {
        type: snapshot.beat.mime || "audio/wav",
      });
      const buffer = await decodeAudioFile(file);
      const analysis =
        snapshot.beat.analysis || analyzeBeatBuffer(buffer, snapshot.beat.fileName);
      useStudio.setState({
        beatBuffer: buffer,
        beatAnalysis: analysis,
        beatObjectUrl: URL.createObjectURL(blob),
      });
    }
  }
}
