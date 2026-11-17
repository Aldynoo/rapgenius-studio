import type { StudioSection } from "@/lib/project-store";
import {
  Disc3,
  History,
  Mic2,
  Settings,
  Sparkles,
  FolderOpen,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  id: StudioSection;
  label: string;
  short: string;
  icon: LucideIcon;
};

/** Sidebar / More sheet — Dashboard is opened via the brand mark, not listed here. */
export const NAV_ITEMS: NavItem[] = [
  { id: "projects", label: "My Projects", short: "Projects", icon: FolderOpen },
  { id: "beat", label: "Beat Analyzer", short: "Beat", icon: Disc3 },
  { id: "lyrics", label: "Lyric Studio", short: "Lyrics", icon: Sparkles },
  { id: "record", label: "Recording Studio", short: "Record", icon: Mic2 },
  { id: "history", label: "Performance History", short: "History", icon: History },
  { id: "settings", label: "Settings", short: "Settings", icon: Settings },
];

/** Primary phone bottom bar — most used workflow steps (no Dashboard). */
export const MOBILE_PRIMARY: StudioSection[] = [
  "projects",
  "beat",
  "lyrics",
  "record",
  "history",
];
