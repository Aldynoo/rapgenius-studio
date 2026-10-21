export type TimedLine = {
  index: number;
  text: string;
  startSec: number;
  endSec: number;
};

const TS_RE = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;

export function parseSyncedLyrics(synced: string): TimedLine[] {
  const rows: { startSec: number; text: string }[] = [];
  for (const raw of synced.split(/\r?\n/)) {
    const stamps: number[] = [];
    let m: RegExpExecArray | null;
    TS_RE.lastIndex = 0;
    while ((m = TS_RE.exec(raw))) {
      const min = Number(m[1]);
      const sec = Number(m[2]);
      const frac = m[3] ? Number(m[3].padEnd(3, "0")) / 1000 : 0;
      stamps.push(min * 60 + sec + frac);
    }
    const text = raw.replace(TS_RE, "").trim();
    if (!text || /^probe$/i.test(text)) continue;
    if (/^(verse|chorus|bridge|intro|outro|hook|pre-chorus)/i.test(text))
      continue;
    for (const startSec of stamps.length ? stamps : []) {
      rows.push({ startSec, text });
    }
  }
  rows.sort((a, b) => a.startSec - b.startSec);

  // Dedupe identical timestamps (keep first)
  const deduped: typeof rows = [];
  for (const row of rows) {
    const prev = deduped[deduped.length - 1];
    if (prev && Math.abs(prev.startSec - row.startSec) < 0.05) continue;
    deduped.push(row);
  }

  return deduped.map((row, index) => {
    const next = deduped[index + 1];
    // Line stays active until the next line starts (not a guessed short window)
    const endSec = next ? next.startSec : row.startSec + 4;
    return { index, text: row.text, startSec: row.startSec, endSec };
  });
}

/**
 * Estimate BPM from gaps between lyric line starts.
 * Prefer gaps that look like 1–2 bars (not tiny ad-libs).
 */
export function estimateBpm(lines: TimedLine[]): number | null {
  if (lines.length < 4) return null;
  const gaps: number[] = [];
  for (let i = 1; i < lines.length; i++) {
    const g = lines[i].startSec - lines[i - 1].startSec;
    // Keep gaps that look like ~1 bar at 70–140 BPM (about 1.7s–3.4s)
    // also allow 2-bar gaps
    if (g >= 1.4 && g <= 7) gaps.push(g);
  }
  if (gaps.length < 3) return null;
  gaps.sort((a, b) => a - b);
  const median = gaps[Math.floor(gaps.length / 2)];
  // Assume most lines ≈ 1 bar
  let bpm = Math.round((60 * 4) / median);
  // If median looks like 2 bars, halve
  if (median > 4.2 && bpm < 75) {
    bpm = Math.round((60 * 8) / median);
  }
  if (bpm < 60 || bpm > 190) return null;
  return bpm;
}

export type BeatPhase = {
  /** Active lyric/bar row, or -1 during intro before first lyric */
  barIndex: number;
  beat: number; // 1-4
  slot: number; // 0-3 → 1 e and a
  subdiv: "1" | "e" | "&" | "a";
  barProgress: number; // 0-1 within current musical bar
  /** Song time used for the clock */
  songTime: number;
};

const SUBDIVS: Array<"1" | "e" | "&" | "a"> = ["1", "e", "&", "a"];

/**
 * Beats always come from a steady BPM clock (so short lines don't race).
 * Lyric row comes from timed line starts.
 */
export function phaseFromTime(
  currentTime: number,
  timed: TimedLine[] | null,
  bpm: number,
  fallbackStartSec = 0,
  barCount = 0,
): BeatPhase | null {
  if (!bpm || bpm < 40) return null;
  if (currentTime < 0) return null;

  const beatDur = 60 / bpm;
  const barDur = beatDur * 4;
  const slotDur = beatDur / 4;

  // Anchor the downbeat clock:
  // - with synced lyrics: first lyric start = beat 1 of a bar
  // - otherwise: fallbackStartSec (usually 0)
  const anchor =
    timed && timed.length > 0 ? timed[0].startSec : fallbackStartSec;

  // Before anchor: still show a pulse from absolute time so UI isn't blank
  const clockTime = currentTime < anchor ? currentTime : currentTime - anchor;
  if (clockTime < 0) return null;

  const intoBar = ((clockTime % barDur) + barDur) % barDur;
  const barProgress = intoBar / barDur;
  const beat = Math.floor(intoBar / beatDur) + 1;
  const intoBeat = intoBar % beatDur;
  const slot = Math.min(3, Math.floor(intoBeat / slotDur));

  // Which lyric line is active?
  let barIndex = -1;
  if (timed && timed.length > 0) {
    if (currentTime < timed[0].startSec) {
      barIndex = -1;
    } else {
      barIndex = 0;
      for (let i = 0; i < timed.length; i++) {
        if (timed[i].startSec <= currentTime) barIndex = i;
        else break;
      }
      // Past last line end — keep last line briefly, then clear
      const last = timed[timed.length - 1];
      if (currentTime >= last.endSec + barDur) {
        barIndex = -1;
      }
    }
  } else if (barCount > 0) {
    const t = currentTime - fallbackStartSec;
    if (t >= 0) {
      barIndex = Math.floor(t / barDur);
      if (barIndex >= barCount) barIndex = -1;
    }
  }

  return {
    barIndex,
    beat,
    slot,
    subdiv: SUBDIVS[slot],
    barProgress,
    songTime: currentTime,
  };
}

/** Format mm:ss for UI */
export function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}
