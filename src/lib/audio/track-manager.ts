/** Local multitrack model for Pro mixing (no cloud). */

export type TrackType = "lead" | "double" | "adlib" | "background";

export type AudioClip = {
  id: string;
  takeId: string;
  /** Timeline start in seconds */
  startTime: number;
  /** Clip length on the timeline in seconds */
  duration: number;
  /** Offset into the source take in seconds */
  offset: number;
};

export type AudioTrack = {
  id: string;
  name: string;
  type: TrackType;
  volume: number;
  pan: number;
  muted: boolean;
  solo: boolean;
  clips: AudioClip[];
};

const DEFAULT_TRACKS: { name: string; type: TrackType }[] = [
  { name: "Lead", type: "lead" },
  { name: "Doubles", type: "double" },
  { name: "Ad-libs", type: "adlib" },
  { name: "Background", type: "background" },
];

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createDefaultTracks(): AudioTrack[] {
  return DEFAULT_TRACKS.map(({ name, type }) => ({
    id: uid(type),
    name,
    type,
    volume: 1,
    pan: 0,
    muted: false,
    solo: false,
    clips: [],
  }));
}

export function addClipToTrack(
  tracks: AudioTrack[],
  trackId: string,
  clip: Omit<AudioClip, "id"> & { id?: string },
): AudioTrack[] {
  const next: AudioClip = {
    id: clip.id ?? uid("clip"),
    takeId: clip.takeId,
    startTime: Math.max(0, clip.startTime),
    duration: Math.max(0, clip.duration),
    offset: Math.max(0, clip.offset),
  };
  return tracks.map((t) =>
    t.id === trackId ? { ...t, clips: [...t.clips, next] } : t,
  );
}

export function removeClipFromTrack(
  tracks: AudioTrack[],
  trackId: string,
  clipId: string,
): AudioTrack[] {
  return tracks.map((t) =>
    t.id === trackId
      ? { ...t, clips: t.clips.filter((c) => c.id !== clipId) }
      : t,
  );
}

export function updateClip(
  tracks: AudioTrack[],
  trackId: string,
  clipId: string,
  patch: Partial<Omit<AudioClip, "id">>,
): AudioTrack[] {
  return tracks.map((t) => {
    if (t.id !== trackId) return t;
    return {
      ...t,
      clips: t.clips.map((c) =>
        c.id === clipId
          ? {
              ...c,
              ...patch,
              startTime:
                patch.startTime != null
                  ? Math.max(0, patch.startTime)
                  : c.startTime,
              duration:
                patch.duration != null
                  ? Math.max(0, patch.duration)
                  : c.duration,
              offset:
                patch.offset != null ? Math.max(0, patch.offset) : c.offset,
            }
          : c,
      ),
    };
  });
}

export function toggleMute(
  tracks: AudioTrack[],
  trackId: string,
): AudioTrack[] {
  return tracks.map((t) =>
    t.id === trackId ? { ...t, muted: !t.muted } : t,
  );
}

export function toggleSolo(
  tracks: AudioTrack[],
  trackId: string,
): AudioTrack[] {
  return tracks.map((t) =>
    t.id === trackId ? { ...t, solo: !t.solo } : t,
  );
}

export function setTrackVolume(
  tracks: AudioTrack[],
  trackId: string,
  volume: number,
): AudioTrack[] {
  const v = Math.max(0, Math.min(2, volume));
  return tracks.map((t) => (t.id === trackId ? { ...t, volume: v } : t));
}

export function setTrackPan(
  tracks: AudioTrack[],
  trackId: string,
  pan: number,
): AudioTrack[] {
  const p = Math.max(-1, Math.min(1, pan));
  return tracks.map((t) => (t.id === trackId ? { ...t, pan: p } : t));
}

/** True when a track should be audible given mute/solo state. */
export function isTrackAudible(track: AudioTrack, tracks: AudioTrack[]): boolean {
  if (track.muted) return false;
  const anySolo = tracks.some((t) => t.solo);
  if (anySolo && !track.solo) return false;
  return true;
}
