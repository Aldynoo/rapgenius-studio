"use client";

import { getTakeBlob, useActiveProject, useStudio } from "@/lib/project-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { ProGate } from "@/components/studio/upgrade-modal";
import {
  base64ToUint8,
  exportProjectArchive,
  importProjectArchive,
} from "@/lib/audio/project-backup";
import { saveTakeBlob } from "@/lib/audio/takes-db";
import { analyzeBeatBuffer, decodeAudioFile } from "@/lib/audio/bpm";

export function ProjectsView() {
  const projects = useStudio((s) => s.projects);
  const activeId = useStudio((s) => s.activeProjectId);
  const createProject = useStudio((s) => s.createProject);
  const setActiveProject = useStudio((s) => s.setActiveProject);
  const deleteProject = useStudio((s) => s.deleteProject);
  const setSection = useStudio((s) => s.setSection);
  const updateActive = useStudio((s) => s.updateActive);
  const setBeat = useStudio((s) => s.setBeat);
  const hydrateTakes = useStudio((s) => s.hydrateTakes);
  const beatUrl = useStudio((s) => s.beatObjectUrl);
  const beatAnalysis = useStudio((s) => s.beatAnalysis);
  const takes = useStudio((s) => s.takes);
  const active = useActiveProject();
  const [name, setName] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const exportActive = async () => {
    if (!active) {
      setNote("Open or create a project first");
      return;
    }
    setBusy(true);
    setNote(null);
    try {
      let beat:
        | { fileName: string; mime?: string; data: Blob }
        | null
        | undefined;
      if (beatUrl && beatAnalysis) {
        const blob = await (await fetch(beatUrl)).blob();
        beat = {
          fileName: beatAnalysis.fileName,
          mime: blob.type || "audio/wav",
          data: blob,
        };
      }
      const takePayloads = [];
      for (const t of takes) {
        const data =
          (await getTakeBlob(t.id)) ||
          (t.objectUrl ? await (await fetch(t.objectUrl)).blob() : null);
        if (!data) continue;
        takePayloads.push({
          id: t.id,
          name: t.name,
          mime: data.type || "audio/webm",
          durationSec: t.durationSec,
          createdAt: t.createdAt,
          data,
        });
      }
      const archive = await exportProjectArchive({
        project: {
          id: active.id,
          name: active.name,
          notes: active.notes,
          updatedAt: active.updatedAt,
        },
        lyrics: active.lyrics,
        styleId: active.lyricStyleId || "auto",
        bpmOverride: active.bpmOverride,
        beat,
        takes: takePayloads,
      });
      const url = URL.createObjectURL(archive);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${active.name.replace(/[^\w\-]+/g, "-") || "project"}.rgs`;
      a.click();
      URL.revokeObjectURL(url);
      setNote("Project exported as .rgs");
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Export failed");
    } finally {
      setBusy(false);
    }
  };

  const importRgs = async (file: File | null) => {
    if (!file) return;
    setBusy(true);
    setNote(null);
    try {
      const archive = await importProjectArchive(file);
      const id = createProject(archive.project.name || "Imported project");
      setActiveProject(id);
      updateActive({
        lyrics: archive.lyrics,
        lyricStyleId: archive.styleId,
        bpmOverride: archive.bpmOverride,
        notes: archive.project.notes || "",
        beatFileName: archive.beat?.fileName || null,
      });
      if (archive.beat?.base64) {
        const bytes = base64ToUint8(archive.beat.base64);
        const copy = new ArrayBuffer(bytes.byteLength);
        new Uint8Array(copy).set(bytes);
        const blob = new Blob([copy], { type: archive.beat.mime });
        const f = new File([blob], archive.beat.fileName, {
          type: archive.beat.mime,
        });
        const buf = await decodeAudioFile(f);
        const analysis = analyzeBeatBuffer(buf, archive.beat.fileName);
        setBeat(buf, analysis, URL.createObjectURL(blob));
      }
      for (const t of archive.takes) {
        const bytes = base64ToUint8(t.base64);
        const copy = new ArrayBuffer(bytes.byteLength);
        new Uint8Array(copy).set(bytes);
        const blob = new Blob([copy], { type: t.mime });
        await saveTakeBlob(t.id, blob, {
          name: t.name,
          projectId: id,
          createdAt: t.createdAt,
          mime: t.mime,
        });
      }
      await hydrateTakes();
      setNote("Project imported");
      setSection("lyrics");
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Import failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="panel-title text-2xl">My Projects</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Save, Save as, and Open write a folder you choose. That folder keeps
          every project, the beat, and settings the way they are.
        </p>
      </header>

      <div className="panel flex flex-wrap gap-2 p-4">
        <Input
          placeholder="New session name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="max-w-xs bg-[var(--bg-elevated)]"
        />
        <Button
          className="bg-[var(--amber)] text-[var(--primary-foreground)]"
          onClick={() => {
            createProject(name.trim() || undefined);
            setName("");
            setSection("lyrics");
          }}
        >
          Create project
        </Button>
      </div>

      <ProGate
        feature="projectBackup"
        fallback={
          <div className="panel p-4 text-sm text-[var(--ink-muted)]">
            <span className="text-[var(--amber)]">Pro</span> · Export / restore
            complete projects as .rgs (includes beat + takes).
          </div>
        }
      >
        <div className="panel flex flex-wrap items-center gap-2 p-4">
          <Button
            variant="outline"
            disabled={busy || !active}
            onClick={() => void exportActive()}
          >
            Export active .rgs
          </Button>
          <label className="inline-flex cursor-pointer items-center rounded-lg border border-[var(--line)] px-3 py-2 text-sm">
            Import .rgs
            <input
              type="file"
              accept=".rgs,application/json,application/x-rapgenius-project"
              className="hidden"
              disabled={busy}
              onChange={(e) => void importRgs(e.target.files?.[0] || null)}
            />
          </label>
          {note && (
            <span className="text-xs text-[var(--amber)]">{note}</span>
          )}
        </div>
      </ProGate>

      <ul className="space-y-2">
        {projects.length === 0 && (
          <li className="panel p-6 text-sm text-[var(--ink-muted)]">
            No projects yet.
          </li>
        )}
        {projects.map((p) => (
          <li
            key={p.id}
            className={
              p.id === activeId
                ? "panel flex flex-wrap items-center gap-3 border-[var(--amber)]/40 p-4"
                : "panel flex flex-wrap items-center gap-3 p-4"
            }
          >
            <div className="min-w-0 flex-1">
              <div className="font-medium">{p.name}</div>
              <div className="text-xs text-[var(--ink-muted)]">
                Updated{" "}
                {new Date(p.updatedAt).toLocaleString("sl-SI", {
                  timeZone: "Europe/Ljubljana",
                })}{" "}
                (Europe/Ljubljana)
                {p.beatFileName ? ` · beat: ${p.beatFileName}` : ""}
                {p.lyrics
                  ? ` · ${p.lyrics.split("\n").filter((l) => l.trim()).length} bars`
                  : ""}
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setActiveProject(p.id);
                setSection("lyrics");
              }}
            >
              Open
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => deleteProject(p.id)}
            >
              Delete
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
