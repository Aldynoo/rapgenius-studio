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

  return rows.map((row, index) => {
    const next = rows[index + 1];
    const endSec = next
      ? Math.max(next.startSec, row.startSec + 0.35)
      : row.startSec + 2.4;
    return { index, text: row.text, startSec: row.startSec, endSec };
  });
}

/** Estimate BPM from timed bars (each line ≈ 1 bar = 4 beats). */
export function estimateBpm(lines: TimedLine[]): number | null {
  if (lines.length < 3) return null;
  const durs = lines
    .slice(0, -1)
    .map((l) => l.endSec - l.startSec)
    .filter((d) => d > 0.6 && d < 8);
  if (durs.length < 2) return null;
  durs.sort((a, b) => a - b);
  const median = durs[Math.floor(durs.length / 2)];
  const bpm = Math.round((60 * 4) / median);
  if (bpm < 55 || bpm > 200) return null;
  return bpm;
}

export type BeatPhase = {
  barIndex: number;
  beat: number; // 1-4
  slot: number; // 0-3 → 1 e & a
  subdiv: "1" | "e" | "&" | "a";
  barProgress: number; // 0-1
};

const SUBDIVS: Array<"1" | "e" | "&" | "a"> = ["1", "e", "&", "a"];

export function phaseFromTime(
  currentTime: number,
  timed: TimedLine[] | null,
  bpm: number,
  /** When no timed lyrics, phase bars from this song time */
  fallbackStartSec = 0,
  barCount = 0,
): BeatPhase | null {
  if (timed && timed.length > 0) {
    let idx = timed.findIndex(
      (l) => currentTime >= l.startSec && currentTime < l.endSec,
    );
    if (idx < 0) {
      // before first / after last
      if (currentTime < timed[0].startSec) return null;
      idx = timed.length - 1;
      if (currentTime >= timed[idx].endSec) return null;
    }
    const line = timed[idx];
    const dur = Math.max(0.25, line.endSec - line.startSec);
    const barProgress = Math.min(
      0.999,
      Math.max(0, (currentTime - line.startSec) / dur),
    );
    const sixteenth = Math.floor(barProgress * 16);
    const beat = Math.floor(sixteenth / 4) + 1;
    const slot = sixteenth % 4;
    return {
      barIndex: idx,
      beat,
      slot,
      subdiv: SUBDIVS[slot],
      barProgress,
    };
  }

  if (!bpm || barCount <= 0) return null;
  const beatDur = 60 / bpm;
  const barDur = beatDur * 4;
  const t = currentTime - fallbackStartSec;
  if (t < 0) return null;
  const barIndex = Math.floor(t / barDur);
  if (barIndex >= barCount) return null;
  const into = t - barIndex * barDur;
  const barProgress = into / barDur;
  const sixteenth = Math.floor(barProgress * 16);
  const beat = Math.floor(sixteenth / 4) + 1;
  const slot = sixteenth % 4;
  return {
    barIndex,
    beat,
    slot,
    subdiv: SUBDIVS[slot],
    barProgress,
  };
}
