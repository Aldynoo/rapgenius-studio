"use client";

import { useStudio } from "@/lib/project-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";

export function ProjectsView() {
  const projects = useStudio((s) => s.projects);
  const activeId = useStudio((s) => s.activeProjectId);
  const createProject = useStudio((s) => s.createProject);
  const setActiveProject = useStudio((s) => s.setActiveProject);
  const deleteProject = useStudio((s) => s.deleteProject);
  const setSection = useStudio((s) => s.setSection);
  const [name, setName] = useState("");

  return (
    <div className="space-y-5">
      <header>
        <h1 className="panel-title text-2xl">My Projects</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Projects autosave lyrics and metadata in this browser. Audio buffers
          stay in-session for privacy and size.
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
            setSection("beat");
          }}
        >
          Create project
        </Button>
      </div>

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
