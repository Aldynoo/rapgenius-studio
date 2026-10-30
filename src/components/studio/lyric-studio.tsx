"use client";

import { useMemo, useState } from "react";
import { useActiveProject, useStudio } from "@/lib/project-store";
import { countSyllables, tokenizeLine } from "@/lib/syllables";
import { buildRhymeAnalysis } from "@/lib/rhyme";
import { buildSongRhymeMap, activeRhymeKeys } from "@/lib/rhyme-words";
import { rhymeColor } from "@/lib/rhyme-colors";
import { distributeToBeats } from "@/lib/beats";
import { analyzeEmphasis } from "@/lib/coach/emphasis";
import { Button } from "@/components/ui/button";
import { PlannedNote } from "@/components/studio/planned";

const DEMO = `I've been working every night trying to make it to the top
Never stopping, never falling even when the pressure doesn't stop
They said I'd fold under the weight, I told them watch me walk
Now every bar I write is proof I never learned to talk soft`;

export function LyricStudioView() {
  const project = useActiveProject();
  const updateActive = useStudio((s) => s.updateActive);
  const createProject = useStudio((s) => s.createProject);
  const setActiveProject = useStudio((s) => s.setActiveProject);
  const [selectedWord, setSelectedWord] = useState<{
    line: number;
    word: string;
    beat: number;
  } | null>(null);

  const lyrics = project?.lyrics ?? "";
  const lines = useMemo(
    () =>
      lyrics
        .split("\n")
        .map((l) => l.trimEnd())
        .filter((l, i, arr) => l.length > 0 || (i > 0 && arr[i - 1].length > 0)),
    [lyrics],
  );
  const cleanLines = lines.filter((l) => l.trim());

  const rhyme = useMemo(() => buildRhymeAnalysis(cleanLines), [cleanLines]);
  const songMap = useMemo(() => buildSongRhymeMap(cleanLines), [cleanLines]);
  const active = useMemo(
    () => activeRhymeKeys(songMap.keyToLetter, songMap.keys),
    [songMap],
  );
  const emphasis = useMemo(() => analyzeEmphasis(cleanLines), [cleanLines]);

  const ensureProject = () => {
    if (!project) {
      const id = createProject("Lyric draft");
      setActiveProject(id);
    }
  };

  const setLyrics = (value: string) => {
    ensureProject();
    updateActive({ lyrics: value });
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="panel-title text-2xl">Lyric Studio</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Write or paste bars. Syllables, beat buckets, rhyme colors, and emphasis
            tips update live. No censorship of hip-hop slang.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setLyrics(DEMO)}
        >
          Load example verse
        </Button>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel flex flex-col p-3">
          <textarea
            value={lyrics}
            onChange={(e) => setLyrics(e.target.value)}
            placeholder="One bar per line…"
            className="studio-scroll min-h-[280px] flex-1 resize-y rounded-lg border border-[var(--line)] bg-[var(--bg-deep)] p-3 font-mono text-sm leading-relaxed text-[var(--ink)] outline-none focus:border-[var(--amber)]/50"
          />
          <div className="mt-2 text-xs text-[var(--ink-muted)]">
            {cleanLines.length} bars ·{" "}
            {cleanLines.reduce(
              (n, l) =>
                n + tokenizeLine(l).reduce((a, w) => a + countSyllables(w), 0),
              0,
            )}{" "}
            syllables · rhyme: {rhyme.dominantName}
          </div>
        </div>

        <div className="panel studio-scroll max-h-[420px] space-y-3 overflow-y-auto p-4">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Colored rhymes + emphasis
          </div>
          {cleanLines.length === 0 && (
            <p className="text-sm text-[var(--ink-muted)]">
              Lyrics appear here with rhyme highlighting once you write a few lines.
            </p>
          )}
          {cleanLines.map((line, i) => {
            const letter = songMap.letters[i];
            const key = songMap.keys[i];
            const color =
              key && active.has(key) && letter !== "–"
                ? rhymeColor(letter)
                : null;
            const tips = emphasis[i]?.tips || [];
            const tipIdx = new Map(tips.map((t) => [t.wordIndex, t]));
            return (
              <div key={i} className="border-b border-[var(--line)]/60 pb-3">
                <div className="mb-1 flex items-center gap-2 text-[10px] text-[var(--ink-muted)]">
                  <span className="font-mono">Bar {i + 1}</span>
                  <span>
                    {tokenizeLine(line).reduce((a, w) => a + countSyllables(w), 0)} syl
                  </span>
                  {color && (
                    <span
                      className="rounded px-1.5 py-0.5 font-semibold"
                      style={{
                        background: color.bg,
                        color: color.fg,
                      }}
                    >
                      end rhyme {letter}
                    </span>
                  )}
                </div>
                <p className="text-sm leading-relaxed">
                  {tokenizeLine(line).map((w, wi) => {
                    const tip = tipIdx.get(wi);
                    const isEnd =
                      wi === tokenizeLine(line).length - 1 && color;
                    return (
                      <button
                        key={wi}
                        type="button"
                        onClick={() => {
                          const dist = distributeToBeats(line);
                          let beat = 1;
                          dist.beats.forEach((b, bi) => {
                            if (b.words.includes(w)) beat = bi + 1;
                          });
                          setSelectedWord({ line: i + 1, word: w, beat });
                        }}
                        className="mr-1 inline rounded px-0.5 hover:bg-[var(--bg-hover)]"
                        style={
                          isEnd
                            ? { color: color.fg, background: color.bg }
                            : tip
                              ? {
                                  fontWeight: 700,
                                  color:
                                    tip.style === "soft"
                                      ? "#9adfff"
                                      : "var(--amber)",
                                }
                              : undefined
                        }
                        title={tip?.tip}
                      >
                        {tip?.style === "strong" || tip?.style === "aggressive"
                          ? w.toUpperCase()
                          : w}
                      </button>
                    );
                  })}
                </p>
                {emphasis[i]?.punchlineWeak && (
                  <p className="mt-1 text-xs text-[var(--yellow)]">
                    Weak landing — stretch or pause before the last word.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {selectedWord && (
        <div className="panel p-4 text-sm">
          <span className="text-[var(--amber)] font-medium">
            “{selectedWord.word}”
          </span>{" "}
          → bar {selectedWord.line}, estimated beat {selectedWord.beat} (even
          distribution until you pick a Flow Coach arrangement).
        </div>
      )}

      <div className="panel p-4">
        <div className="panel-title text-base">Beat grid preview</div>
        <div className="mt-3 space-y-2">
          {cleanLines.slice(0, 8).map((line, i) => {
            const { beats, totalSyllables } = distributeToBeats(line);
            return (
              <div
                key={i}
                className="grid grid-cols-[2rem_1fr_1fr_1fr_1fr_3rem] gap-1 text-xs"
              >
                <div className="font-mono text-[var(--ink-muted)]">{i + 1}</div>
                {beats.map((b, bi) => (
                  <div
                    key={bi}
                    className="rounded bg-[var(--bg-elevated)] px-1.5 py-1"
                  >
                    <div className="text-[9px] text-[var(--ink-muted)]">
                      Beat {bi + 1} · {b.label}
                    </div>
                    <div className="truncate text-[var(--ink)]">
                      {b.words.join(" ") || "—"}
                    </div>
                  </div>
                ))}
                <div className="flex items-center justify-end font-mono text-[var(--amber)]">
                  {totalSyllables}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <PlannedNote>
        Cloud STT word-level timestamps and phoneme alignment ship in a later phase.
        Until then, placement is estimated from syllable distribution against your BPM grid.
      </PlannedNote>
    </div>
  );
}
