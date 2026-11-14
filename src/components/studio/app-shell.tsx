"use client";

import { StudioSidebar } from "@/components/studio/sidebar";
import { MobileBottomNav, MobileMoreSheet } from "@/components/studio/mobile-nav";
import { DashboardView } from "@/components/studio/dashboard";
import { ProjectsView } from "@/components/studio/projects";
import { BeatAnalyzerView } from "@/components/studio/beat-analyzer";
import { LyricStudioView } from "@/components/studio/lyric-studio";
import { FlowCoachView } from "@/components/studio/flow-coach";
import { RecordingStudioView } from "@/components/studio/recording-studio";
import { LegendaryLabView } from "@/components/studio/legendary-lab";
import { PracticeCenterView } from "@/components/studio/practice-center";
import { PerformanceHistoryView } from "@/components/studio/history";
import { SettingsView } from "@/components/studio/settings";
import { useActiveProject, useStudio } from "@/lib/project-store";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export function StudioAppShell() {
  const sectionRaw = useStudio((s) => s.section);
  const setSection = useStudio((s) => s.setSection);
  const section =
    (sectionRaw as string) === "breath" ? "lyrics" : sectionRaw;
  useEffect(() => {
    if ((sectionRaw as string) === "breath") setSection("lyrics");
  }, [sectionRaw, setSection]);
  const project = useActiveProject();
  const [drawer, setDrawer] = useState(false);
  const [more, setMore] = useState(false);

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
              <span className="panel-title text-sm text-[var(--ink)]">
                RapGenius
              </span>
            )}
          </div>
        </header>

        <main className="studio-scroll flex-1 overflow-y-auto overflow-x-hidden px-3 py-3 pb-[calc(4.75rem+env(safe-area-inset-bottom))] sm:px-4 sm:py-4 md:p-6 md:pb-6">
          <div className="mx-auto w-full max-w-6xl">
            {section === "dashboard" && <DashboardView />}
            {section === "projects" && <ProjectsView />}
            {section === "beat" && <BeatAnalyzerView />}
            {section === "lyrics" && <LyricStudioView />}
            {section === "flow" && <FlowCoachView />}
            {section === "record" && <RecordingStudioView />}
            {section === "legendary" && <LegendaryLabView />}
            {section === "practice" && <PracticeCenterView />}
            {section === "history" && <PerformanceHistoryView />}
            {section === "settings" && <SettingsView />}
          </div>
        </main>
      </div>

      <MobileBottomNav onOpenMore={() => setMore(true)} />
      <MobileMoreSheet open={more} onClose={() => setMore(false)} />
    </div>
  );
}

function sectionLabel(s: string) {
  const map: Record<string, string> = {
    dashboard: "Dashboard",
    projects: "My Projects",
    beat: "Beat Analyzer",
    lyrics: "Lyric Studio",
    flow: "Flow Coach",
    record: "Recording Studio",
    legendary: "Legendary Flow Lab",
    practice: "Practice Center",
    history: "Performance History",
    settings: "Settings",
  };
  return map[s] || s;
}
