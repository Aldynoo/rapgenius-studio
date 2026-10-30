import type { BreathLineAnalysis } from "@/lib/coach/breath";
import type { LineEmphasis } from "@/lib/coach/emphasis";
import { countSyllables, tokenizeLine } from "@/lib/syllables";
import { buildRhymeAnalysis } from "@/lib/rhyme";

export type CoachNote = {
  id: string;
  severity: "info" | "tip" | "warn";
  bar?: number;
  message: string;
};

export function buildCoachNotes(
  lines: string[],
  bpm: number,
  breath: BreathLineAnalysis[],
  emphasis: LineEmphasis[],
): CoachNote[] {
  const notes: CoachNote[] = [];
  const rhyme = buildRhymeAnalysis(lines);

  notes.push({
    id: "tempo",
    severity: "info",
    message: `Working at ${bpm} BPM. Coaching below is from lyric density, rhyme structure, and breath demand — not invented timestamps.`,
  });

  // Density spikes
  lines.forEach((line, i) => {
    const syl = tokenizeLine(line).reduce((n, w) => n + countSyllables(w), 0);
    if (syl >= 16) {
      notes.push({
        id: `dense-${i}`,
        severity: "warn",
        bar: i + 1,
        message: `Bar ${i + 1} packs ${syl} syllables. Consider moving two words, or switching bars ${i + 1}–${i + 2} into double-time then space.`,
      });
    } else if (syl <= 4 && line.trim()) {
      notes.push({
        id: `sparse-${i}`,
        severity: "tip",
        bar: i + 1,
        message: `Bar ${i + 1} is sparse (${syl} syllables) — leave the instrumental room, or use it as a pause before a punchline.`,
      });
    }
  });

  // Flow monotony: similar syllable counts
  if (lines.length >= 4) {
    const counts = lines.map((l) =>
      tokenizeLine(l).reduce((n, w) => n + countSyllables(w), 0),
    );
    const avg = counts.reduce((a, b) => a + b, 0) / counts.length;
    const variance =
      counts.reduce((a, c) => a + Math.pow(c - avg, 2), 0) / counts.length;
    if (variance < 4 && avg > 8) {
      notes.push({
        id: "mono",
        severity: "tip",
        message:
          "Cadence is very consistent across the verse. Try a different rhythmic pattern in bars 5–8 (double-time or laid-back) so the ear resets.",
      });
    }
  }

  // Structure map suggestion
  if (lines.length >= 8) {
    notes.push({
      id: "structure",
      severity: "tip",
      message:
        "Suggested energy map: bars 1–4 conversational; 5–8 denser rhyme; 9–12 optional double-time; last 2 bars slow into the punchline.",
    });
  }

  for (const b of breath) {
    if (b.hard) {
      notes.push({
        id: `breath-hard-${b.lineIndex}`,
        severity: "warn",
        bar: b.lineIndex + 1,
        message: `Natural breath opportunity before bar ${b.lineIndex + 1}. Taking a full breath there makes the next phrase easier.`,
      });
    }
  }

  for (const e of emphasis) {
    if (e.punchlineWeak) {
      notes.push({
        id: `punch-${e.lineIndex}`,
        severity: "tip",
        bar: e.lineIndex + 1,
        message: `Bar ${e.lineIndex + 1} ends soft. Hold the final syllable or leave a short pause before the last word for impact.`,
      });
    }
  }

  if (rhyme.dominantName) {
    notes.push({
      id: "rhyme",
      severity: "info",
      message: `Rhyme read: ${rhyme.dominantName} (${rhyme.dominantPattern}). ${rhyme.plainEnglish}`,
    });
  }

  return notes;
}
