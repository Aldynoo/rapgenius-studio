export type LyricsHit = {
  lyrics: string;
  source: string;
  artist: string;
  title: string;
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

/** Reject stub / placeholder entries (LRCLIB sometimes returns "probe"). */
function isUsableLyrics(raw: string): boolean {
  const text = normalizeLyrics(raw);
  if (text.length < 40) return false;
  const lines = text.split("\n").filter(Boolean);
  if (lines.length < 4) return false;
  if (/^(probe|test|n\/a|instrumental)$/i.test(text.trim())) return false;
  return true;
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
  const hit = results.find((t) => {
    if (t.instrumental) return false;
    const raw =
      t.plainLyrics || (t.syncedLyrics ? stripSynced(t.syncedLyrics) : "");
    return raw && isUsableLyrics(raw);
  });
  if (!hit) return null;
  const raw =
    hit.plainLyrics || (hit.syncedLyrics ? stripSynced(hit.syncedLyrics) : "");
  if (!raw?.trim() || !isUsableLyrics(raw)) return null;
  return {
    lyrics: normalizeLyrics(raw),
    source: "LRCLIB",
    artist: hit.artistName,
    title: hit.trackName,
  };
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
  const raw =
    hit.plainLyrics || (hit.syncedLyrics ? stripSynced(hit.syncedLyrics) : "");
  if (!raw?.trim() || !isUsableLyrics(raw)) return null;
  return {
    lyrics: normalizeLyrics(raw),
    source: "LRCLIB",
    artist: hit.artistName,
    title: hit.trackName,
  };
}

async function lyricsOvh(artist: string, title: string): Promise<LyricsHit | null> {
  const url = `https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = (await res.json()) as { lyrics?: string };
  if (!data.lyrics?.trim()) return null;
  return {
    lyrics: normalizeLyrics(data.lyrics),
    source: "lyrics.ovh",
    artist,
    title,
  };
}

export async function fetchLyrics(
  artist: string,
  title: string,
): Promise<LyricsHit | null> {
  const attempts = [
    () => getLrcLibExact(artist, title),
    () => searchLrcLib(artist, title),
    () => lyricsOvh(artist, title),
  ];
  for (const attempt of attempts) {
    try {
      const hit = await attempt();
      if (hit?.lyrics) return hit;
    } catch {
      // try next source
    }
  }
  return null;
}
