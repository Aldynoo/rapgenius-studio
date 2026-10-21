import { estimateBpm, parseSyncedLyrics, type TimedLine } from "./sync";

export type LyricsHit = {
  lyrics: string;
  source: string;
  artist: string;
  title: string;
  timedLines: TimedLine[] | null;
  bpm: number | null;
};

type LrcLibTrack = {
  id: number;
  trackName: string;
  artistName: string;
  plainLyrics: string | null;
  syncedLyrics: string | null;
  instrumental: boolean;
};

function stripSynced(synced: string): string {
  return synced
    .split("\n")
    .map((line) => line.replace(/\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]/g, "").trim())
    .filter(Boolean)
    .join("\n");
}

function normalizeLyrics(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => {
      if (!l) return false;
      if (/^\[.*\]$/.test(l)) return false;
      if (/^(verse|chorus|bridge|intro|outro|hook|pre-chorus)\s*\d*$/i.test(l))
        return false;
      return true;
    })
    .join("\n");
}

function isUsableLyrics(raw: string): boolean {
  const text = normalizeLyrics(raw);
  if (text.length < 40) return false;
  const lines = text.split("\n").filter(Boolean);
  if (lines.length < 4) return false;
  if (/^(probe|test|n\/a|instrumental)$/i.test(text.trim())) return false;
  return true;
}

function fromTrack(hit: LrcLibTrack): LyricsHit | null {
  const timed = hit.syncedLyrics ? parseSyncedLyrics(hit.syncedLyrics) : null;
  const raw =
    (timed && timed.length >= 4
      ? timed.map((t) => t.text).join("\n")
      : null) ||
    hit.plainLyrics ||
    (hit.syncedLyrics ? stripSynced(hit.syncedLyrics) : "");
  if (!raw?.trim() || !isUsableLyrics(raw)) return null;
  const lyrics = normalizeLyrics(raw);
  const usableTimed =
    timed && timed.length >= 4
      ? timed.filter((t) => lyrics.split("\n").includes(t.text) || true)
      : null;
  // Prefer timed lines that match normalized lyric line count closely
  let timedLines: TimedLine[] | null = null;
  if (usableTimed && usableTimed.length >= 4) {
    const plainLines = lyrics.split("\n");
    if (Math.abs(usableTimed.length - plainLines.length) <= 3) {
      timedLines = usableTimed.map((t, i) => ({ ...t, index: i }));
    } else if (usableTimed.length >= plainLines.length) {
      timedLines = plainLines.map((text, i) => {
        const src = usableTimed[i] || usableTimed[usableTimed.length - 1];
        return {
          index: i,
          text,
          startSec: src.startSec,
          endSec: src.endSec,
        };
      });
    }
  }
  return {
    lyrics,
    source: timedLines ? "LRCLIB (synced)" : "LRCLIB",
    artist: hit.artistName,
    title: hit.trackName,
    timedLines,
    bpm: timedLines ? estimateBpm(timedLines) : null,
  };
}

async function searchLrcLib(
  artist: string,
  title: string,
): Promise<LyricsHit | null> {
  const q = encodeURIComponent(`${artist} ${title}`.trim());
  const res = await fetch(`https://lrclib.net/api/search?q=${q}`, {
    headers: { "User-Agent": "FlowBar/1.0 (lyric-learning-app)" },
  });
  if (!res.ok) return null;
  const results = (await res.json()) as LrcLibTrack[];
  // Prefer tracks that have real synced lyrics
  const ranked = [...results].sort((a, b) => {
    const as = a.syncedLyrics && !/probe/i.test(a.syncedLyrics) ? 1 : 0;
    const bs = b.syncedLyrics && !/probe/i.test(b.syncedLyrics) ? 1 : 0;
    return bs - as;
  });
  for (const t of ranked) {
    if (t.instrumental) continue;
    const hit = fromTrack(t);
    if (hit) return hit;
  }
  return null;
}

async function getLrcLibExact(
  artist: string,
  title: string,
): Promise<LyricsHit | null> {
  const params = new URLSearchParams({
    artist_name: artist,
    track_name: title,
  });
  const res = await fetch(`https://lrclib.net/api/get?${params}`, {
    headers: { "User-Agent": "FlowBar/1.0 (lyric-learning-app)" },
  });
  if (!res.ok) return null;
  const hit = (await res.json()) as LrcLibTrack;
  if (hit.instrumental) return null;
  return fromTrack(hit);
}

async function lyricsOvh(artist: string, title: string): Promise<LyricsHit | null> {
  const url = `https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = (await res.json()) as { lyrics?: string };
  if (!data.lyrics?.trim() || !isUsableLyrics(data.lyrics)) return null;
  return {
    lyrics: normalizeLyrics(data.lyrics),
    source: "lyrics.ovh",
    artist,
    title,
    timedLines: null,
    bpm: null,
  };
}

export async function fetchLyrics(
  artist: string,
  title: string,
): Promise<LyricsHit | null> {
  const attempts = [
    () => searchLrcLib(artist, title),
    () => getLrcLibExact(artist, title),
    () => lyricsOvh(artist, title),
  ];
  for (const attempt of attempts) {
    try {
      const hit = await attempt();
      if (hit?.lyrics) return hit;
    } catch {
      // next
    }
  }
  return null;
}
