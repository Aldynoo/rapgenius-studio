"use client";

import { StudioSidebar } from "@/components/studio/sidebar";
import { MobileBottomNav } from "@/components/studio/mobile-nav";
import { DashboardView } from "@/components/studio/dashboard";
import { ProjectsView } from "@/components/studio/projects";
import { LyricStudioView } from "@/components/studio/lyric-studio";
import { SettingsView } from "@/components/studio/settings";
import { StudioSaveBar } from "@/components/studio/studio-save";
import {
  useActiveProject,
  useStudio,
  type StudioSection,
} from "@/lib/project-store";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const REMAP: Record<string, StudioSection> = {
  breath: "lyrics",
  flow: "lyrics",
  practice: "lyrics",
  legendary: "lyrics",
  beat: "lyrics",
  record: "lyrics",
  history: "lyrics",
};

export function StudioAppShell() {
  const sectionRaw = useStudio((s) => s.section);
  const setSection = useStudio((s) => s.setSection);
  const remapped = REMAP[sectionRaw as string];
  const section: StudioSection = remapped ?? sectionRaw;
  useEffect(() => {
    if (remapped) setSection(remapped);
  }, [remapped, setSection]);
  const project = useActiveProject();
  const [drawer, setDrawer] = useState(false);

  return (
    <div className="flex h-[100dvh] max-h-[100dvh] overflow-hidden bg-[var(--bg-deep)]">
      <div className="hidden h-full md:flex">
        <StudioSidebar />
      </div>

      <div
        className={cn(
          "fixed inset-y-0 left-0 z-40 transition-transform duration-200 md:hidden",
          drawer ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <StudioSidebar onNavigate={() => setDrawer(false)} />
      </div>
      {drawer && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          aria-label="Close navigation"
          onClick={() => setDrawer(false)}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center gap-2 border-b border-[var(--line)] bg-[var(--bg-panel)] px-3 pt-[env(safe-area-inset-top)] sm:px-4 md:px-5">
          <button
            type="button"
            className="rounded-md p-2 text-[var(--ink-muted)] hover:bg-[var(--bg-hover)] md:hidden"
            onClick={() => setDrawer((v) => !v)}
            aria-label={drawer ? "Close menu" : "Open menu"}
          >
            {drawer ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="min-w-0 flex-1 truncate text-sm text-[var(--ink-muted)]">
            {project ? (
              <>
                <span className="text-[var(--ink)]">{project.name}</span>
                <span className="mx-1.5 opacity-40">/</span>
                <span>{sectionLabel(section)}</span>
              </>
            ) : (
              <button
                type="button"
                className="panel-title text-left text-sm text-[var(--ink)]"
                onClick={() => setSection("dashboard")}
              >
                RapGenius Studio
              </button>
            )}
          </div>
        </header>
        <StudioSaveBar />

        <main className="studio-scroll flex-1 overflow-y-auto overflow-x-hidden px-3 py-3 pb-[calc(4.75rem+env(safe-area-inset-bottom))] sm:px-4 sm:py-4 md:p-6 md:pb-6">
          <div className="mx-auto w-full max-w-6xl">
            {section === "dashboard" && <DashboardView />}
            {section === "projects" && <ProjectsView />}
            {section === "lyrics" && <LyricStudioView />}
            {section === "settings" && <SettingsView />}
          </div>
        </main>
      </div>

      <MobileBottomNav />
    </div>
  );
}

function sectionLabel(s: string) {
  const map: Record<string, string> = {
    dashboard: "Dashboard",
    projects: "My Projects",
    lyrics: "Lyric Studio",
    settings: "Settings",
  };
  return map[s] || s;
}
