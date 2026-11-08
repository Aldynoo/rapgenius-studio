"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { PlannedNote } from "@/components/studio/planned";
import { cn } from "@/lib/utils";
import { useStudio } from "@/lib/project-store";
import {
  ARTIST_LABS,
  playLegendGuide,
  scheduleLegendCadence,
  type CadenceProfileId,
} from "@/lib/coach/legend-cadence";
import { stopGuide } from "@/lib/coach/murmur";
import { Headphones, Square } from "lucide-react";

export function LegendaryLabView() {
  const [artistId, setArtistId] = useState(ARTIST_LABS[0].id);
  const lab = ARTIST_LABS.find((l) => l.id === artistId)!;
  const [eraId, setEraId] = useState<CadenceProfileId>(lab.eras[0].id);
  const era = lab.eras.find((e) => e.id === eraId) || lab.eras[0];

  const setSection = useStudio((s) => s.setSection);
  const bpm = useStudio((s) => s.beatAnalysis?.bpm) || 90;
  const updateActive = useStudio((s) => s.updateActive);
  const createProject = useStudio((s) => s.createProject);
  const activeProjectId = useStudio((s) => s.activeProjectId);

  const [auditioning, setAuditioning] = useState(false);
  const [liveWord, setLiveWord] = useState<number | null>(null);
  const [liveStyle, setLiveStyle] = useState<string | null>(null);
  const [countBeat, setCountBeat] = useState<number | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);

  const timed = useMemo(
    () => scheduleLegendCadence(era.example, bpm, era.id),
    [era.example, era.id, bpm],
  );

  const selectArtist = (id: string) => {
    setArtistId(id);
    const next = ARTIST_LABS.find((l) => l.id === id)!;
    setEraId(next.eras[0].id);
  };

  const hear = async () => {
    stopGuide();
    setAudioError(null);
    setAuditioning(true);
    setLiveWord(null);
    setLiveStyle(null);
    try {
      await playLegendGuide(era.example, bpm, era.id, (ev) => {
        if (ev.kind === "countin" || ev.kind === "beat")
          setCountBeat(ev.beat ?? null);
        if (ev.kind === "word") {
          setLiveWord(ev.wordIndex ?? null);
          setLiveStyle(ev.emphasisStyle || null);
        }
        if (ev.kind === "done") {
          setLiveWord(null);
          setLiveStyle(null);
          setCountBeat(null);
        }
      });
    } catch (e) {
      setAudioError(
        e instanceof Error
          ? e.message
          : "Audio blocked — unmute the tab and tap Hear again.",
      );
    } finally {
      setAuditioning(false);
      setLiveWord(null);
      setLiveStyle(null);
      setCountBeat(null);
    }
  };

  const loadIntoStudio = () => {
    if (!activeProjectId) createProject(`${lab.artist} · ${era.label}`);
    updateActive({
      lyrics: lab.eras.map((e) => e.example).join("\n"),
    });
    setSection("flow");
  };

  const beatSec = 60 / bpm;
  const barSec = beatSec * 4;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="panel-title text-2xl sm:text-3xl">Legendary Flow Lab</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Era-accurate <strong className="text-[var(--ink)]">cadence engines</strong> on a
          kick–clap pocket — hear how SSLP sits different from Relapse, Blueprint from
          Reasonable Doubt. Technique only, never copyrighted lyrics or voice clones.
        </p>
      </header>

      <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {ARTIST_LABS.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => selectArtist(l.id)}
            className={cn(
              "shrink-0 rounded-full px-3 py-2 text-xs font-semibold",
              artistId === l.id
                ? "text-[var(--primary-foreground)]"
                : "bg-[var(--bg-elevated)] text-[var(--ink-muted)]",
            )}
            style={artistId === l.id ? { background: l.color } : undefined}
          >
            {l.artist.replace("-inspired", "")}
          </button>
        ))}
      </div>

      <div
        className="panel overflow-hidden p-4 sm:p-5"
        style={{ boxShadow: `inset 3px 0 0 ${lab.color}` }}
      >
        <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: lab.color }}>
          Choose era
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {lab.eras.map((e) => (
            <button
              key={e.id}
              type="button"
              onClick={() => setEraId(e.id)}
              className={cn(
                "rounded-lg border px-3 py-2 text-left text-xs transition",
                eraId === e.id
                  ? "border-transparent text-[var(--primary-foreground)]"
                  : "border-[var(--line)] bg-[var(--bg-elevated)] text-[var(--ink-muted)]",
              )}
              style={eraId === e.id ? { background: lab.color } : undefined}
            >
              <div className="font-semibold">{e.label}</div>
              <div className="opacity-80">{e.years}</div>
            </button>
          ))}
        </div>

        <h2 className="panel-title mt-5 text-xl">{era.label}</h2>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">{era.feel}</p>

        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          <Insight title="How to rap it" body={era.howToRap} color={lab.color} />
          <Insight title="Impact" body={era.impact} color={lab.color} />
          <Insight title="Lyrical aim" body={era.lyrical} color={lab.color} />
        </div>

        {/* Live pocket */}
        <div className="mt-5 rounded-xl border border-[var(--line)] bg-[var(--bg-deep)] p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            <span>Kick–clap + era cadence</span>
            <span style={{ color: lab.color }}>{bpm} BPM</span>
          </div>

          <div className="mt-2 flex gap-1.5">
            {[1, 2, 3, 4].map((b) => (
              <div
                key={b}
                className={cn(
                  "flex h-11 flex-1 flex-col items-center justify-center rounded-lg text-[10px] font-mono",
                  countBeat === b ? "beat-on" : "bg-[var(--bg-elevated)] text-[var(--ink-muted)]",
                )}
                style={
                  countBeat === b
                    ? { background: `${lab.color}33`, color: lab.color }
                    : undefined
                }
              >
                <span className="text-sm font-bold">{b}</span>
                <span>{b % 2 === 1 ? "KICK" : "CLAP"}</span>
              </div>
            ))}
          </div>

          <p className="mt-4 text-base font-medium leading-relaxed sm:text-lg">
            {timed.map((w, i) => (
              <span
                key={i}
                className={cn(
                  "mr-1.5 inline-block rounded px-1 transition",
                  liveWord === i && "text-[var(--primary-foreground)]",
                  w.emphasis && liveWord !== i && "font-bold",
                )}
                style={
                  liveWord === i
                    ? { background: lab.color }
                    : w.emphasis
                      ? { color: lab.color }
                      : undefined
                }
              >
                {w.word}
                {w.emphasisStyle && liveWord === i && (
                  <span className="ml-1 text-[9px] font-bold uppercase opacity-90">
                    {w.emphasisStyle}
                  </span>
                )}
              </span>
            ))}
          </p>
          {liveStyle && (
            <div className="mt-2 text-xs font-bold uppercase tracking-wide" style={{ color: lab.color }}>
              Land: {liveStyle}
              {liveStyle === "punch" && " — short, hard attack"}
              {liveStyle === "stretch" && " — hold the vowel"}
              {liveStyle === "strong" && " — lean into it"}
              {liveStyle === "soft" && " — pull back"}
            </div>
          )}
          <p className="mt-2 text-xs text-[var(--ink-muted)]">{era.note}</p>

          {/* 16th visualization of THIS era's schedule */}
          <div className="mt-3 grid gap-0.5" style={{ gridTemplateColumns: "repeat(16, minmax(0,1fr))" }}>
            {Array.from({ length: 16 }, (_, i) => {
              const t0 = (i / 16) * barSec;
              const t1 = ((i + 1) / 16) * barSec;
              const hit = timed.findIndex((w) => w.atSec >= t0 && w.atSec < t1);
              const live = hit >= 0 && liveWord === hit;
              return (
                <div
                  key={i}
                  className={cn(
                    "flex h-7 items-center justify-center rounded-sm text-[8px]",
                    i % 4 === 0 ? "bg-[var(--bg-hover)]" : "bg-[var(--bg-panel)]",
                  )}
                  style={
                    live
                      ? { background: lab.color, color: "#140f05" }
                      : hit >= 0
                        ? { background: `${lab.color}44`, color: lab.color }
                        : undefined
                  }
                >
                  {hit >= 0 ? "●" : i % 4 === 0 ? (i / 4) % 2 === 0 ? "K" : "C" : ""}
                </div>
              );
            })}
          </div>

          {audioError && (
            <div className="mt-3 rounded-lg bg-[var(--red-soft)] px-3 py-2 text-sm text-[#ffb0b0]">
              {audioError}
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              disabled={auditioning}
              onClick={() => void hear()}
              style={{ background: lab.color, color: "#140f05" }}
              className="min-h-11 flex-1 sm:flex-none"
            >
              <Headphones className="mr-1.5 h-4 w-4" />
              {auditioning ? "Playing era pocket…" : "Hear this era"}
            </Button>
            {auditioning && (
              <Button size="sm" variant="outline" onClick={() => stopGuide()}>
                <Square className="h-3.5 w-3.5" />
              </Button>
            )}
            <Button variant="outline" className="min-h-11" onClick={loadIntoStudio}>
              Load era examples → Flow
            </Button>
            <Button variant="outline" className="min-h-11" onClick={() => setSection("record")}>
              Record this feel
            </Button>
          </div>
        </div>
      </div>

      <PlannedNote>
        Cadences are rhythmic profiles inspired by eras — not recreations of songs or
        voices. Use them to train impact + lyric placement on your own writing.
      </PlannedNote>
    </div>
  );
}

function Insight({
  title,
  body,
  color,
}: {
  title: string;
  body: string;
  color: string;
}) {
  return (
    <div className="rounded-lg px-3 py-2.5" style={{ background: `${color}18` }}>
      <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color }}>
        {title}
      </div>
      <p className="mt-1 text-xs leading-relaxed text-[var(--ink)]">{body}</p>
    </div>
  );
}
