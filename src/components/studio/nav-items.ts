import type { StudioSection } from "@/lib/project-store";
import {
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
  { id: "lyrics", label: "Lyric Studio", short: "Lyrics", icon: Sparkles },
  { id: "settings", label: "Settings", short: "Settings", icon: Settings },
];

/** Primary phone bottom bar. */
export const MOBILE_PRIMARY: StudioSection[] = ["projects", "lyrics", "settings"];
