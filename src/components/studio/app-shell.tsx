"use client";

import { StudioSidebar } from "@/components/studio/sidebar";
import { DashboardView } from "@/components/studio/dashboard";
import { ProjectsView } from "@/components/studio/projects";
import { BeatAnalyzerView } from "@/components/studio/beat-analyzer";
import { LyricStudioView } from "@/components/studio/lyric-studio";
import { FlowCoachView } from "@/components/studio/flow-coach";
import { BreathCoachView } from "@/components/studio/breath-coach";
import { RecordingStudioView } from "@/components/studio/recording-studio";
import { LegendaryLabView } from "@/components/studio/legendary-lab";
import { PracticeCenterView } from "@/components/studio/practice-center";
import { PerformanceHistoryView } from "@/components/studio/history";
import { SettingsView } from "@/components/studio/settings";
import { useActiveProject, useStudio } from "@/lib/project-store";
import { Menu } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function StudioAppShell() {
  const section = useStudio((s) => s.section);
  const project = useActiveProject();
  const [mobileNav, setMobileNav] = useState(false);

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-[var(--bg-deep)]">
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-40 transition-transform md:static md:translate-x-0",
          mobileNav ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <StudioSidebar />
      </div>
      {mobileNav && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          aria-label="Close navigation"
          onClick={() => setMobileNav(false)}
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center gap-3 border-b border-[var(--line)] bg-[var(--bg-panel)] px-3 md:px-5">
          <button
            type="button"
            className="rounded-md p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-hover)] md:hidden"
            onClick={() => setMobileNav((v) => !v)}
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="truncate text-sm text-[var(--ink-muted)]">
            {project ? (
              <>
                <span className="text-[var(--ink)]">{project.name}</span>
                <span className="mx-2 opacity-40">/</span>
                <span className="capitalize">{sectionLabel(section)}</span>
              </>
            ) : (
              <span>RapGenius AI Studio</span>
            )}
          </div>
        </header>
        <main
          className="studio-scroll flex-1 overflow-y-auto p-4 md:p-6"
          onClick={() => setMobileNav(false)}
        >
          {section === "dashboard" && <DashboardView />}
          {section === "projects" && <ProjectsView />}
          {section === "beat" && <BeatAnalyzerView />}
          {section === "lyrics" && <LyricStudioView />}
          {section === "flow" && <FlowCoachView />}
          {section === "breath" && <BreathCoachView />}
          {section === "record" && <RecordingStudioView />}
          {section === "legendary" && <LegendaryLabView />}
          {section === "practice" && <PracticeCenterView />}
          {section === "history" && <PerformanceHistoryView />}
          {section === "settings" && <SettingsView />}
        </main>
      </div>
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
    breath: "Breath Coach",
    record: "Recording Studio",
    legendary: "Legendary Flow Lab",
    practice: "Practice Center",
    history: "Performance History",
    settings: "Settings",
  };
  return map[s] || s;
}
