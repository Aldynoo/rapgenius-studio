"use client";

import { useEffect, useMemo, useState } from "react";
import { useActiveProject, useStudio } from "@/lib/project-store";
import { countSyllables, tokenizeLine } from "@/lib/syllables";
import { buildRhymeAnalysis } from "@/lib/rhyme";
import { buildSongRhymeMap, activeRhymeKeys } from "@/lib/rhyme-words";
import { rhymeColor } from "@/lib/rhyme-colors";
import {
  ALL_STYLE_OPTIONS,
  beatBarCapacity,
  getStyleOption,
  packLyricsToBars,
  placeBarsOnBeats,
  type LyricStyleId,
} from "@/lib/coach/lyric-layout";
import {
  critiqueKey,
  critiqueLyrics,
  type WordCritique,
} from "@/lib/coach/lyric-critique";
import {
  analyzeBreathMap,
  breathLabel,
  type BreathKind,
} from "@/lib/coach/breath";
import { Button } from "@/components/ui/button";
import { PlannedNote } from "@/components/studio/planned";
import { cn } from "@/lib/utils";
import { Wand2 } from "lucide-react";

function breathChip(kind: BreathKind) {
  switch (kind) {
    case "full":
      return "breath-full";
    case "quick":
      return "breath-quick";
    case "optional":
      return "breath-optional";
    case "hard":
      return "breath-hard";
  }
}

const DEMO = `I've been working every night trying to make it to the top
Never stopping, never falling even when the pressure doesn't stop
They said I'd fold under the weight, I told them watch me walk
Now every bar I write is proof I never learned to talk soft`;

export function LyricStudioView() {
  const project = useActiveProject();
  const updateActive = useStudio((s) => s.updateActive);
  const createProject = useStudio((s) => s.createProject);
  const setActiveProject = useStudio((s) => s.setActiveProject);
  const beatAnalysis = useStudio((s) => s.beatAnalysis);

  const [draft, setDraft] = useState("");
  const [hover, setHover] = useState<WordCritique | null>(null);
  const [appliedNote, setAppliedNote] = useState<string | null>(null);
  const [selectedWord, setSelectedWord] = useState<{
    line: number;
    word: string;
    beat: number;
  } | null>(null);

  const lyrics = project?.lyrics ?? "";
  const styleId = (project?.lyricStyleId || "auto") as LyricStyleId;
  const style = getStyleOption(styleId);
  const bpm = project?.bpmOverride || beatAnalysis?.bpm || 90;

  const cleanLines = useMemo(
    () =>
      lyrics
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean),
    [lyrics],
  );

  const rhyme = useMemo(() => buildRhymeAnalysis(cleanLines), [cleanLines]);
  const songMap = useMemo(() => buildSongRhymeMap(cleanLines), [cleanLines]);
  const active = useMemo(
    () => activeRhymeKeys(songMap.keyToLetter, songMap.keys),
    [songMap],
  );

  const placements = useMemo(
    () => placeBarsOnBeats(cleanLines, styleId, bpm),
    [cleanLines, styleId, bpm],
  );

  const critique = useMemo(
    () => critiqueLyrics(cleanLines, styleId),
    [cleanLines, styleId],
  );

  const breathMap = useMemo(
    () => analyzeBreathMap(cleanLines, bpm),
    [cleanLines, bpm],
  );

  const issuesByWord = useMemo(() => {
    const map = new Map<string, WordCritique[]>();
    for (const c of critique.flat) {
      const k = `${c.barIndex}:${c.wordIndex}`;
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(c);
    }
    return map;
  }, [critique]);

  const capacity = beatBarCapacity(
    beatAnalysis?.durationSec,
    bpm,
    beatAnalysis?.barTimes.length,
  );
  const barCount = cleanLines.length;
  const totalSyl = cleanLines.reduce(
    (n, l) => n + tokenizeLine(l).reduce((a, w) => a + countSyllables(w), 0),
    0,
  );
  const room =
    capacity == null ? null : capacity - barCount;

  const ensureProject = () => {
    if (!project) {
      const id = createProject("Lyric draft");
      setActiveProject(id);
    }
  };

  useEffect(() => {
    if (!appliedNote) return;
    const t = window.setTimeout(() => setAppliedNote(null), 2500);
    return () => window.clearTimeout(t);
  }, [appliedNote]);

  const setLyrics = (value: string) => {
    // createProject already sets activeProjectId synchronously
    if (!project) createProject("Lyric draft");
    updateActive({ lyrics: value });
  };

  const applyRewriteOption = (critique: WordCritique, opt: string) => {
    const lines = [...cleanLines];
    const bar = lines[critique.barIndex] || "";
    const words = tokenizeLine(bar);
    let next = bar;

    if (opt.includes("Split →") || opt.includes("Split ->")) {
      const a =
        opt.match(/Bar A:\s*[“"']([^”"']+)[”"']/)?.[1] ||
        words.slice(0, Math.floor(words.length / 2)).join(" ");
      const b =
        opt.match(/Bar B:\s*[“"']([^”"']+)[”"']/)?.[1] ||
        words.slice(Math.floor(words.length / 2)).join(" ");
      lines[critique.barIndex] = a;
      if (b) lines.splice(critique.barIndex + 1, 0, b);
      setLyrics(lines.join("\n"));
      setHover(null);
      setAppliedNote(`Split bar ${critique.barIndex + 1} into two lines`);
      return;
    }

    if (opt.startsWith("Trim fillers")) {
      const kept =
        opt.match(/keep:\s*[“"']([^”"']+)[”"']/)?.[1] ||
        words
          .filter((w) => {
            const c = w.toLowerCase().replace(/[^a-z']/g, "");
            return ![
              "just",
              "like",
              "really",
              "very",
              "basically",
              "literally",
              "actually",
              "kinda",
              "sorta",
            ].includes(c);
          })
          .join(" ");
      next = kept;
    } else if (opt.startsWith("Cut the middle")) {
      const mid = Math.floor(words.length / 2);
      next = [
        ...words.slice(0, Math.max(0, mid - 1)),
        ...words.slice(mid + 2),
      ].join(" ");
    } else if (
      !opt.startsWith("(empty") &&
      !opt.startsWith("Keep “") &&
      !opt.startsWith('Keep "')
    ) {
      next = opt;
    } else {
      // Fallback: drop the flagged word
      next = words.filter((_, i) => i !== critique.wordIndex).join(" ");
    }

    if (!next.trim()) next = bar;
    lines[critique.barIndex] = next;
    setLyrics(lines.join("\n"));
    setDraft((d) => (d.trim() && d.includes(bar) ? d.replace(bar, next) : d));
    setHover(null);
    setAppliedNote(`Updated bar ${critique.barIndex + 1}`);
  };

  const setStyle = (id: LyricStyleId) => {
    ensureProject();
    updateActive({ lyricStyleId: id });
  };

  const applyPack = (raw?: string) => {
    ensureProject();
    const source = raw ?? (draft.trim() ? draft : lyrics);
    const packed = packLyricsToBars(source, styleId);
    setLyrics(packed.text);
    setDraft("");
  };

  const groupedStyles = useMemo(() => {
    const groups = new Map<string, typeof ALL_STYLE_OPTIONS>();
    for (const s of ALL_STYLE_OPTIONS) {
      if (!groups.has(s.group)) groups.set(s.group, []);
      groups.get(s.group)!.push(s);
    }
    return [...groups.entries()];
  }, []);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="panel-title text-2xl sm:text-3xl">Lyric Studio</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Paste any text → pack into bars for your chosen flow/era. Red words
            need work — hover for why and what to change.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => setLyrics(DEMO)}>
          Load example verse
        </Button>
      </header>

      {/* Style picker */}
      <div className="panel space-y-3 p-4">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
          Rap style / era (drives bar length + beat placement)
        </div>
        <div className="studio-scroll flex gap-2 overflow-x-auto pb-1">
          {groupedStyles.map(([group, opts]) => (
            <div key={group} className="shrink-0">
              <div className="mb-1 px-1 text-[9px] uppercase tracking-wider text-[var(--ink-muted)]">
                {group}
              </div>
              <div className="flex gap-1.5">
                {opts.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    title={s.blurb}
                    onClick={() => setStyle(s.id)}
                    className={cn(
                      "rounded-lg px-2.5 py-1.5 text-left text-[11px] font-medium transition",
                      styleId === s.id
                        ? "bg-[var(--amber)] text-[var(--primary-foreground)]"
                        : "bg-[var(--bg-elevated)] text-[var(--ink-muted)] hover:text-[var(--ink)]",
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-[var(--ink-muted)]">
          <span className="text-[var(--amber)]">{style.label}</span> — {style.blurb}{" "}
          · target {style.targetSyl[0]}–{style.targetSyl[1]} syl/bar
        </p>
      </div>

      {/* Bar capacity meter */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Meter
          label="Your bars"
          value={String(barCount)}
          sub={`${totalSyl} syllables total`}
          tone="amber"
        />
        <Meter
          label="Beat can hold"
          value={capacity == null ? "—" : String(capacity)}
          sub={
            beatAnalysis
              ? `${beatAnalysis.fileName} · ${bpm} BPM · ${beatAnalysis.durationSec.toFixed(0)}s`
              : "Upload a beat to lock capacity"
          }
          tone="cyan"
        />
        <Meter
          label="Room left"
          value={
            room == null ? "—" : room >= 0 ? `${room} bars` : `${Math.abs(room)} over`
          }
          sub={
            room == null
              ? "Load instrumental in Beat Analyzer"
              : room >= 0
                ? "Lyrics fit the instrumental length"
                : "Trim bars or use a longer beat"
          }
          tone={room != null && room < 0 ? "red" : "green"}
        />
      </div>

      {/* Paste → pack */}
      <div className="panel space-y-3 p-4">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
          Paste raw lyrics (any line breaks)
        </div>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Dump your whole verse/song here — then pack into bars for the selected style…"
          className="studio-scroll min-h-[120px] w-full resize-y rounded-lg border border-[var(--line)] bg-[var(--bg-deep)] p-3 font-mono text-sm leading-relaxed text-[var(--ink)] outline-none focus:border-[var(--amber)]/50"
        />
        <div className="flex flex-wrap gap-2">
          <Button
            className="bg-[var(--amber)] text-[var(--primary-foreground)]"
            onClick={() => applyPack()}
            disabled={!draft.trim() && !lyrics.trim()}
          >
            <Wand2 className="mr-1.5 h-4 w-4" />
            Pack into bars ({style.label})
          </Button>
          <Button
            variant="outline"
            onClick={() => applyPack(lyrics)}
            disabled={!lyrics.trim()}
          >
            Re-pack current lyrics
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Editable bars */}
        <div className="panel flex flex-col p-3">
          <div className="mb-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            <span>Bars (one per line)</span>
            <span>
              {barCount} / {capacity ?? "?"} bars
            </span>
          </div>
          <textarea
            value={lyrics}
            onChange={(e) => setLyrics(e.target.value)}
            placeholder="Packed bars appear here — edit freely…"
            className="studio-scroll min-h-[280px] flex-1 resize-y rounded-lg border border-[var(--line)] bg-[var(--bg-deep)] p-3 font-mono text-sm leading-relaxed text-[var(--ink)] outline-none focus:border-[var(--amber)]/50"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
            <span>
              {critique.flat.length} coaching flags · rhyme: {rhyme.dominantName}
            </span>
            {appliedNote && (
              <span className="font-semibold text-[var(--amber)]">
                {appliedNote}
              </span>
            )}
          </div>
        </div>

        {/* Annotated view with red flags */}
        <div className="panel flex flex-col p-4">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Coach view — red = needs work · blue chips = breaths
          </div>
          <div className="mt-1 flex flex-wrap gap-1.5 text-[10px]">
            <span className={cn("rounded px-1.5 py-0.5 font-semibold", breathChip("full"))}>
              FULL
            </span>
            <span className={cn("rounded px-1.5 py-0.5 font-semibold", breathChip("quick"))}>
              QUICK
            </span>
            <span className={cn("rounded px-1.5 py-0.5 font-semibold", breathChip("optional"))}>
              OPTIONAL
            </span>
            <span className={cn("rounded px-1.5 py-0.5 font-semibold", breathChip("hard"))}>
              HIGH DEMAND
            </span>
          </div>
          <div className="studio-scroll mt-3 max-h-[360px] flex-1 space-y-3 overflow-y-auto">
            {cleanLines.length === 0 && (
              <p className="text-sm text-[var(--ink-muted)]">
                Pack or write lyrics to see red flags and beat placement.
              </p>
            )}
            {cleanLines.map((line, i) => {
              const letter = songMap.letters[i];
              const key = songMap.keys[i];
              const color =
                key && active.has(key) && letter !== "–"
                  ? rhymeColor(letter)
                  : null;
              const words = tokenizeLine(line);
              const barIssues = critique.byBar[i]?.issues || [];
              const breaths = breathMap[i]?.marks || [];
              const breathAfter = new Map(
                breaths.map((m) => [m.afterWordIndex, m]),
              );
              return (
                <div key={i} className="border-b border-[var(--line)]/50 pb-3">
                  <div className="mb-1 flex flex-wrap items-center gap-2 text-[10px] text-[var(--ink-muted)]">
                    <span className="font-mono">Bar {i + 1}</span>
                    <span>
                      {tokenizeLine(line).reduce(
                        (a, w) => a + countSyllables(w),
                        0,
                      )}{" "}
                      syl
                    </span>
                    {breathMap[i] && (
                      <span className="text-[var(--cyan)]">
                        breath demand {Math.round(breathMap[i].demand * 100)}%
                      </span>
                    )}
                    {barIssues.length > 0 && (
                      <span className="rounded bg-[var(--red-soft)] px-1.5 py-0.5 font-semibold text-[#ff9a9a]">
                        {barIssues.length} flag{barIssues.length === 1 ? "" : "s"}
                      </span>
                    )}
                    {color && (
                      <span
                        className="rounded px-1.5 py-0.5 font-semibold"
                        style={{ background: color.bg, color: color.fg }}
                      >
                        end {letter}
                      </span>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed">
                    {breathAfter.has(-1) && (
                      <span
                        className={cn(
                          "mr-1 inline-block rounded px-1.5 py-0.5 text-[9px] font-bold",
                          breathChip(breathAfter.get(-1)!.kind),
                        )}
                        title={breathAfter.get(-1)!.reason}
                      >
                        {breathLabel(breathAfter.get(-1)!.kind)}
                      </span>
                    )}
                    {words.map((w, wi) => {
                      const issues = issuesByWord.get(`${i}:${wi}`) || [];
                      const bad = issues[0];
                      const isEnd = wi === words.length - 1 && color;
                      const br = breathAfter.get(wi);
                      return (
                        <span key={wi}>
                          <button
                            type="button"
                            className={cn(
                              "mr-1 inline rounded px-0.5",
                              bad &&
                                "bg-[var(--red-soft)] font-semibold text-[#ff7a7a] underline decoration-[#ff7a7a]/40 underline-offset-2",
                              !bad && isEnd && "font-medium",
                            )}
                            style={
                              !bad && isEnd
                                ? { color: color.fg, background: color.bg }
                                : undefined
                            }
                            onMouseEnter={() => bad && setHover(bad)}
                            onMouseLeave={() => setHover(null)}
                            onFocus={() => bad && setHover(bad)}
                            onBlur={() => setHover(null)}
                            onClick={() => {
                              const place = placements[i];
                              let beat = 1;
                              place?.beats.forEach((b) => {
                                if (b.words.includes(w)) beat = b.beat;
                              });
                              setSelectedWord({ line: i + 1, word: w, beat });
                              if (bad) setHover(bad);
                            }}
                            title={
                              bad ? `${bad.title}: ${bad.tip}` : undefined
                            }
                          >
                            {w}
                          </button>
                          {br && br.kind !== "hard" && (
                            <span
                              className={cn(
                                "mr-1 inline-block rounded px-1.5 py-0.5 text-[9px] font-bold",
                                breathChip(br.kind),
                              )}
                              title={br.reason}
                            >
                              {breathLabel(br.kind)}
                            </span>
                          )}
                        </span>
                      );
                    })}
                    {breathMap[i]?.hard && (
                      <span
                        className={cn(
                          "ml-0.5 inline-block rounded px-1.5 py-0.5 text-[9px] font-bold",
                          breathChip("hard"),
                        )}
                      >
                        HIGH DEMAND
                      </span>
                    )}
                  </p>
                </div>
              );
            })}
          </div>

          {hover && (
            <div className="mt-3 rounded-lg border border-[var(--red)]/35 bg-[var(--bg-deep)] p-3 text-sm">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#ff9a9a]">
                {hover.title}
              </div>
              <p className="mt-1 text-[var(--ink)]">{hover.tip}</p>
              <div className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--cyan)]">
                Better suited (keeps your narrative)
              </div>
              <ul className="mt-1 space-y-1.5">
                {(hover.options || []).map((opt, oi) => (
                  <li key={oi}>
                    <button
                      type="button"
                      className="w-full rounded-md bg-[var(--bg-elevated)] px-2.5 py-1.5 text-left text-xs text-[var(--ink)] hover:bg-[var(--amber-soft)] hover:text-[var(--amber)]"
                      onClick={() => applyRewriteOption(hover, opt)}
                    >
                      <span className="font-mono text-[var(--amber)]">
                        {oi + 1}.
                      </span>{" "}
                      {opt}
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[10px] text-[var(--ink-muted)]">
                Bar {hover.barIndex + 1} · “{hover.word}” · {hover.kind} · click
                an option to apply when it’s a full-line rewrite
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Beat grid for style */}
      <div className="panel p-4">
        <div className="panel-title text-base">
          Beat placement · {style.label}
        </div>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          Words bucketed to kicks (1,3) / claps (2,4) for this style. Click a
          flagged word above to focus.
        </p>
        <div className="mt-3 space-y-2">
          {placements.slice(0, 16).map((row) => (
            <div
              key={row.barIndex}
              className="grid grid-cols-[2.25rem_1fr_1fr_1fr_1fr_2.5rem] gap-1 text-xs"
            >
              <div className="font-mono text-[var(--ink-muted)]">
                {row.barIndex + 1}
              </div>
              {row.beats.map((b) => (
                <div
                  key={b.beat}
                  className={cn(
                    "rounded bg-[var(--bg-elevated)] px-1.5 py-1",
                    selectedWord?.line === row.barIndex + 1 &&
                      selectedWord.beat === b.beat &&
                      "ring-1 ring-[var(--amber)]",
                  )}
                >
                  <div className="text-[9px] text-[var(--ink-muted)]">
                    {b.beat} {b.beat % 2 === 1 ? "kick" : "clap"}
                  </div>
                  <div className="truncate text-[var(--ink)]">
                    {b.words.join(" ") || "—"}
                  </div>
                </div>
              ))}
              <div
                className={cn(
                  "flex items-center justify-end font-mono",
                  row.syllables > style.targetSyl[1]
                    ? "text-[var(--red)]"
                    : row.syllables < style.targetSyl[0]
                      ? "text-[var(--yellow)]"
                      : "text-[var(--amber)]",
                )}
              >
                {row.syllables}
              </div>
            </div>
          ))}
          {placements.length > 16 && (
            <p className="text-xs text-[var(--ink-muted)]">
              Showing first 16 of {placements.length} bars.
            </p>
          )}
        </div>
      </div>

      {/* Issue list */}
      {critique.flat.length > 0 && (
        <div className="panel space-y-2 p-4">
          <div className="panel-title text-base">All coaching flags</div>
          {critique.flat.slice(0, 40).map((c) => (
            <button
              key={critiqueKey(c)}
              type="button"
              className="block w-full rounded-md bg-[var(--bg-elevated)] px-3 py-2 text-left text-sm hover:bg-[var(--bg-hover)]"
              onClick={() => setHover(c)}
              onMouseEnter={() => setHover(c)}
            >
              <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                BAR {c.barIndex + 1}
              </span>{" "}
              <span className="font-semibold text-[#ff9a9a]">{c.title}</span>
              <span className="text-[var(--ink-muted)]"> — {c.tip}</span>
            </button>
          ))}
        </div>
      )}

      <PlannedNote>
        Packing, breaths, and red flags are rule-based for the selected style (2
        feels per legend artist). Hover a red word for what’s wrong plus 2–3
        rewrite options you can click to apply. Upload a beat for capacity.
      </PlannedNote>
    </div>
  );
}

function Meter({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub: string;
  tone: "amber" | "cyan" | "green" | "red";
}) {
  const color =
    tone === "amber"
      ? "var(--amber)"
      : tone === "cyan"
        ? "var(--cyan)"
        : tone === "green"
          ? "var(--green)"
          : "var(--red)";
  return (
    <div className="panel p-4">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
        {label}
      </div>
      <div className="mt-1 text-2xl font-semibold" style={{ color }}>
        {value}
      </div>
      <div className="mt-1 truncate text-xs text-[var(--ink-muted)]">{sub}</div>
    </div>
  );
}
