"use client";

import { openStudio, saveStudio, savedFolder } from "@/lib/studio-files";
import { useState } from "react";

export function StudioSaveBar() {
  const [folder, setFolder] = useState<string | null>(savedFolder());
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(task: () => Promise<string | null>, done: string) {
    setBusy(true);
    setNote("");
    try {
      const next = await task();
      if (next) {
        setFolder(next);
        setNote(done);
      }
    } catch (error) {
      setNote(error instanceof Error ? error.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-[var(--line)] bg-[var(--bg-deep)] px-3 py-2 text-xs sm:px-4">
      <button
        type="button"
        className="rounded-md bg-[var(--amber)] px-3 py-1.5 font-semibold text-[var(--primary-foreground)] disabled:opacity-60"
        disabled={busy}
        onClick={() => void run(() => saveStudio(false), "Saved")}
      >
        Save
      </button>
      <button
        type="button"
        className="rounded-md border border-[var(--line)] px-3 py-1.5 disabled:opacity-60"
        disabled={busy}
        onClick={() => void run(() => saveStudio(true), "Saved")}
      >
        Save as
      </button>
      <button
        type="button"
        className="rounded-md border border-[var(--line)] px-3 py-1.5 disabled:opacity-60"
        disabled={busy}
        onClick={() => void run(() => openStudio(), "Opened")}
      >
        Open
      </button>
      <span className="min-w-0 truncate text-[var(--ink-muted)]">
        {note
          ? `${note}${folder ? ` · ${folder.replace(/^browser:/, "")}` : ""}`
          : folder?.replace(/^browser:/, "") || "Lyrics, beat, and settings"}
      </span>
    </div>
  );
}
