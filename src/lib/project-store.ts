"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  deleteTakeBlob,
  listTakeRecords,
  loadTakeBlob,
  renameTakeBlob,
  saveTakeBlob,
} from "@/lib/audio/takes-db";

export type StudioSection =
  | "dashboard"
  | "projects"
  | "beat"
  | "lyrics"
  | "flow"
  | "breath"
  | "record"
  | "legendary"
  | "practice"
  | "history"
  | "settings";

export type BeatAnalysis = {
  bpm: number;
  durationSec: number;
  sampleRate: number;
  peaks: number[];
  beatTimes: number[];
  barTimes: number[];
  confidence: number;
  fileName: string;
};

export type LyricBar = {
  id: string;
  text: string;
  section: "verse" | "hook" | "bridge" | "outro" | "other";
};

export type TakeMeta = {
  id: string;
  name: string;
  createdAt: number;
  durationSec: number;
  projectId: string | null;
  objectUrl?: string;
};

export type RapProject = {
  id: string;
  name: string;
  updatedAt: number;
  lyrics: string;
  lyricBars: LyricBar[];
  beatFileName: string | null;
  bpmOverride: number | null;
  notes: string;
  /** Flow Coach style or Legendary era id */
  lyricStyleId?: string;
};

type StudioState = {
  section: StudioSection;
  setSection: (s: StudioSection) => void;
  projects: RapProject[];
  activeProjectId: string | null;
  createProject: (name?: string) => string;
  setActiveProject: (id: string) => void;
  updateActive: (patch: Partial<RapProject>) => void;
  deleteProject: (id: string) => void;
  beatBuffer: AudioBuffer | null;
  beatAnalysis: BeatAnalysis | null;
  beatObjectUrl: string | null;
  setBeat: (
    buffer: AudioBuffer,
    analysis: BeatAnalysis,
    objectUrl: string,
  ) => void;
  clearBeat: () => void;
  takes: TakeMeta[];
  takesHydrated: boolean;
  hydrateTakes: () => Promise<void>;
  addTakeFromBlob: (blob: Blob, name?: string) => Promise<TakeMeta>;
  renameTake: (id: string, name: string) => Promise<void>;
  deleteTake: (id: string) => Promise<void>;
  clearTakes: () => Promise<void>;
};

function uid(prefix = "p") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function emptyProject(name: string): RapProject {
  return {
    id: uid("p"),
    name,
    updatedAt: Date.now(),
    lyrics: "",
    lyricBars: [],
    beatFileName: null,
    bpmOverride: null,
    notes: "",
    lyricStyleId: "auto",
  };
}

function nextRapName(takes: TakeMeta[]) {
  const nums = takes
    .map((t) => /^rap\s+(\d+)$/i.exec(t.name)?.[1])
    .filter(Boolean)
    .map((n) => Number(n));
  const next = nums.length ? Math.max(...nums) + 1 : takes.length + 1;
  return `Rap ${next}`;
}

export const useStudio = create<StudioState>()(
  persist(
    (set, get) => ({
      section: "dashboard",
      setSection: (section) => set({ section }),
      projects: [],
      activeProjectId: null,
      createProject: (name) => {
        const p = emptyProject(name || `Untitled Session`);
        set((s) => ({
          projects: [p, ...s.projects],
          activeProjectId: p.id,
        }));
        return p.id;
      },
      setActiveProject: (id) => set({ activeProjectId: id }),
      updateActive: (patch) => {
        const id = get().activeProjectId;
        if (!id) return;
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === id ? { ...p, ...patch, updatedAt: Date.now() } : p,
          ),
        }));
      },
      deleteProject: (id) =>
        set((s) => ({
          projects: s.projects.filter((p) => p.id !== id),
          activeProjectId:
            s.activeProjectId === id
              ? s.projects.find((p) => p.id !== id)?.id ?? null
              : s.activeProjectId,
        })),
      beatBuffer: null,
      beatAnalysis: null,
      beatObjectUrl: null,
      setBeat: (beatBuffer, beatAnalysis, beatObjectUrl) => {
        const prev = get().beatObjectUrl;
        if (prev && prev !== beatObjectUrl) URL.revokeObjectURL(prev);
        set({ beatBuffer, beatAnalysis, beatObjectUrl });
        get().updateActive({ beatFileName: beatAnalysis.fileName });
      },
      clearBeat: () => {
        const prev = get().beatObjectUrl;
        if (prev) URL.revokeObjectURL(prev);
        set({ beatBuffer: null, beatAnalysis: null, beatObjectUrl: null });
      },
      takes: [],
      takesHydrated: false,
      hydrateTakes: async () => {
        if (typeof indexedDB === "undefined") {
          set({ takesHydrated: true });
          return;
        }
        try {
          const rows = await listTakeRecords();
          const takes: TakeMeta[] = rows
            .map((r) => ({
              id: r.id,
              name: r.name,
              createdAt: r.createdAt,
              durationSec: 0,
              projectId: r.projectId,
              objectUrl: URL.createObjectURL(r.blob),
            }))
            .sort((a, b) => b.createdAt - a.createdAt);
          // Revoke previous session URLs
          for (const t of get().takes) {
            if (t.objectUrl) URL.revokeObjectURL(t.objectUrl);
          }
          set({ takes, takesHydrated: true });
        } catch {
          set({ takesHydrated: true });
        }
      },
      addTakeFromBlob: async (blob, name) => {
        const id = uid("take");
        const takeName = name?.trim() || nextRapName(get().takes);
        const projectId = get().activeProjectId;
        const createdAt = Date.now();
        await saveTakeBlob(id, blob, {
          name: takeName,
          projectId,
          createdAt,
          mime: blob.type || "audio/webm",
        });
        const objectUrl = URL.createObjectURL(blob);
        const take: TakeMeta = {
          id,
          name: takeName,
          createdAt,
          durationSec: 0,
          projectId,
          objectUrl,
        };
        set((s) => ({ takes: [take, ...s.takes] }));
        return take;
      },
      renameTake: async (id, name) => {
        const trimmed = name.trim() || "Untitled rap";
        await renameTakeBlob(id, trimmed).catch(() => undefined);
        set((s) => ({
          takes: s.takes.map((t) => (t.id === id ? { ...t, name: trimmed } : t)),
        }));
      },
      deleteTake: async (id) => {
        const take = get().takes.find((t) => t.id === id);
        if (take?.objectUrl) URL.revokeObjectURL(take.objectUrl);
        await deleteTakeBlob(id).catch(() => undefined);
        set((s) => ({ takes: s.takes.filter((t) => t.id !== id) }));
      },
      clearTakes: async () => {
        for (const t of get().takes) {
          if (t.objectUrl) URL.revokeObjectURL(t.objectUrl);
          await deleteTakeBlob(t.id).catch(() => undefined);
        }
        set({ takes: [] });
      },
    }),
    {
      name: "rapgenius-studio-v1",
      partialize: (s) => ({
        projects: s.projects,
        activeProjectId: s.activeProjectId,
        section: s.section,
      }),
    },
  ),
);

export function useActiveProject() {
  return useStudio((s) => s.projects.find((p) => p.id === s.activeProjectId) || null);
}

/** Load take blob for export/download */
export async function getTakeBlob(id: string) {
  return loadTakeBlob(id);
}
