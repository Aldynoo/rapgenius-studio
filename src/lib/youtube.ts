const YT_ID_RE =
  /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;

export function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(YT_ID_RE);
  return match?.[1] ?? null;
}

export type YouTubeMeta = {
  videoId: string;
  title: string;
  authorName: string;
  thumbnailUrl?: string;
};

export async function fetchYouTubeMeta(videoId: string): Promise<YouTubeMeta> {
  const url = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;
  const res = await fetch(url, { next: { revalidate: 3600 } });
  if (!res.ok) {
    throw new Error(
      res.status === 404
        ? "Video not found or unavailable."
        : `Could not read YouTube metadata (${res.status}).`,
    );
  }
  const data = (await res.json()) as {
    title: string;
    author_name: string;
    thumbnail_url?: string;
  };
  return {
    videoId,
    title: data.title,
    authorName: data.author_name,
    thumbnailUrl: data.thumbnail_url,
  };
}

const NOISE =
  /\b(official\s*(music\s*)?video|official\s*audio|lyrics?\s*(video)?|lyric\s*video|audio|hd|4k|remaster(ed)?|visuali[sz]er|topic|vevo)\b/gi;

export function parseArtistTitle(
  videoTitle: string,
  channelName?: string,
): { artist: string; title: string } {
  let cleaned = videoTitle
    .replace(/\[[^\]]*]/g, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(NOISE, " ")
    .replace(/\s+/g, " ")
    .trim();

  const separators = [" - ", " – ", " — ", " | ", " ~ "];
  for (const sep of separators) {
    if (cleaned.includes(sep)) {
      const [left, ...rest] = cleaned.split(sep);
      const right = rest.join(sep).trim();
      if (left.trim() && right) {
        return { artist: left.trim(), title: right.replace(NOISE, "").trim() };
      }
    }
  }

  const byMatch = cleaned.match(/^(.+?)\s+by\s+(.+)$/i);
  if (byMatch) {
    return { artist: byMatch[2].trim(), title: byMatch[1].trim() };
  }

  const artist =
    channelName
      ?.replace(/Vevo$/i, "")
      .replace(/Topic$/i, "")
      .replace(/Official$/i, "")
      .trim() || "Unknown Artist";

  return { artist, title: cleaned || videoTitle };
}
