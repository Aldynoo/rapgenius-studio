"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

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
  /** Object URL — session only, not persisted as blob */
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
  /** Session audio (not persisted) */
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
  addTake: (take: TakeMeta) => void;
  clearTakes: () => void;
};

function uid() {
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function emptyProject(name: string): RapProject {
  return {
    id: uid(),
    name,
    updatedAt: Date.now(),
    lyrics: "",
    lyricBars: [],
    beatFileName: null,
    bpmOverride: null,
    notes: "",
  };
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
            s.activeProjectId === id ? s.projects[0]?.id ?? null : s.activeProjectId,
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
      addTake: (take) => set((s) => ({ takes: [take, ...s.takes] })),
      clearTakes: () => {
        for (const t of get().takes) {
          if (t.objectUrl) URL.revokeObjectURL(t.objectUrl);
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
