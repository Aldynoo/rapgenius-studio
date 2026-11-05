import type { StudioSection } from "@/lib/project-store";
import {
  Activity,
  Disc3,
  FlaskConical,
  History,
  LayoutDashboard,
  Mic2,
  Settings,
  Sparkles,
  FolderOpen,
  Wind,
  Dumbbell,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  id: StudioSection;
  label: string;
  short: string;
  icon: LucideIcon;
};

export const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard", short: "Home", icon: LayoutDashboard },
  { id: "projects", label: "My Projects", short: "Projects", icon: FolderOpen },
  { id: "beat", label: "Beat Analyzer", short: "Beat", icon: Disc3 },
  { id: "lyrics", label: "Lyric Studio", short: "Lyrics", icon: Sparkles },
  { id: "flow", label: "Flow Coach", short: "Flow", icon: Activity },
  { id: "breath", label: "Breath Coach", short: "Breath", icon: Wind },
  { id: "record", label: "Recording Studio", short: "Record", icon: Mic2 },
  {
    id: "legendary",
    label: "Legendary Flow Lab",
    short: "Lab",
    icon: FlaskConical,
  },
  { id: "practice", label: "Practice Center", short: "Practice", icon: Dumbbell },
  { id: "history", label: "Performance History", short: "History", icon: History },
  { id: "settings", label: "Settings", short: "Settings", icon: Settings },
];

/** Primary phone bottom bar — most used workflow steps */
export const MOBILE_PRIMARY: StudioSection[] = [
  "dashboard",
  "beat",
  "lyrics",
  "flow",
  "record",
];
