"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ProGate, UpgradeModal } from "@/components/studio/upgrade-modal";
import {
  createDefaultTracks,
  addClipToTrack,
  toggleMute,
  toggleSolo,
  setTrackVolume,
  type AudioTrack,
} from "@/lib/audio/track-manager";
import { mixClipsToBuffer, exportMixedWav } from "@/lib/audio/audio-mixer";
import {
  EFFECTS_PRESET_IDS,
  createEffectsChain,
  type EffectsPresetId,
} from "@/lib/audio/effects-chain";
import { getTakeBlob, type TakeMeta } from "@/lib/project-store";
import { saveAudioAs } from "@/lib/audio/export-audio";

export function ProRecordingPanel({
  takes,
  bpm,
}: {
  takes: TakeMeta[];
  bpm: number;
}) {
  const [tracks, setTracks] = useState<AudioTrack[]>(() => createDefaultTracks());
  const [preset, setPreset] = useState<EffectsPresetId>("clean");
  const [compMap, setCompMap] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [upgrade, setUpgrade] = useState(false);
  const barSec = (60 / Math.max(40, bpm)) * 4;

  const leadId = tracks[0]?.id;

  const assignTakeToLead = (takeId: string) => {
    if (!leadId) return;
    const take = takes.find((t) => t.id === takeId);
    setTracks((prev) => {
      const cleared = prev.map((t) =>
        t.id === leadId ? { ...t, clips: [] } : t,
      );
      return addClipToTrack(cleared, leadId, {
        takeId,
        startTime: 0,
        duration: Math.max(0.5, take?.durationSec || 8),
        offset: 0,
      });
    });
    setNote(`Lead ← ${take?.name || takeId}`);
  };

  const renderComp = async () => {
    setBusy(true);
    setNote(null);
    try {
      const bars = Object.keys(compMap)
        .map(Number)
        .sort((a, b) => a - b);
      if (!bars.length) throw new Error("Pick takes for at least one bar");
      const clips: {
        buffer: AudioBuffer;
        startTime: number;
        offset: number;
        duration: number;
      }[] = [];
      let sampleRate = 44100;
      for (const bar of bars) {
        const takeId = compMap[bar];
        const blob =
          (await getTakeBlob(takeId)) ||
          (takes.find((t) => t.id === takeId)?.objectUrl
            ? await (await fetch(takes.find((t) => t.id === takeId)!.objectUrl!)).blob()
            : null);
        if (!blob) continue;
        const ctx = new AudioContext();
        const buf = await ctx.decodeAudioData((await blob.arrayBuffer()).slice(0));
        sampleRate = buf.sampleRate;
        await ctx.close();
        clips.push({
          buffer: buf,
          startTime: bar * barSec,
          offset: bar * barSec,
          duration: barSec,
        });
      }
      if (!clips.length) throw new Error("Could not load take audio");
      const mixed = await mixClipsToBuffer(clips, sampleRate);
      const wav = exportMixedWav(mixed);
      await saveAudioAs({ blob: wav, fileName: "comp-vocal", format: "wav" });
      setNote("Comp exported as WAV");
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Comp failed");
    } finally {
      setBusy(false);
    }
  };

  const previewFx = async () => {
    const take = takes[0];
    if (!take?.objectUrl) {
      setNote("Record a take first");
      return;
    }
    const ctx = new AudioContext();
    const chain = createEffectsChain(ctx, preset);
    const res = await fetch(take.objectUrl);
    const buf = await ctx.decodeAudioData((await res.arrayBuffer()).slice(0));
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(chain.input);
    chain.output.connect(ctx.destination);
    src.start();
    src.onended = () => {
      chain.dispose();
      void ctx.close();
    };
    setNote(`Previewing “${preset}” on ${take.name}`);
  };

  return (
    <>
      <ProGate
        feature="multitrack"
        fallback={
          <div className="panel p-4">
            <div className="panel-title text-base">Pro recording tools</div>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Multitrack, real take comps, vocal FX, and punch-in — unlock Pro
              to use them locally.
            </p>
            <Button
              className="mt-3 bg-[var(--amber)] text-[var(--primary-foreground)]"
              onClick={() => setUpgrade(true)}
            >
              Unlock Pro
            </Button>
          </div>
        }
      >
        <div className="panel space-y-4 p-4">
          <div className="panel-title text-base">Multitrack · Pro</div>
          <div className="space-y-2">
            {tracks.map((t) => (
              <div
                key={t.id}
                className="flex flex-wrap items-center gap-2 rounded-lg bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              >
                <span className="min-w-[6rem] font-medium text-[var(--ink)]">
                  {t.name}
                </span>
                <button
                  type="button"
                  className="rounded px-2 py-0.5 text-xs text-[var(--ink-muted)] hover:bg-[var(--bg-hover)]"
                  onClick={() => setTracks((p) => toggleMute(p, t.id))}
                >
                  {t.muted ? "Unmute" : "Mute"}
                </button>
                <button
                  type="button"
                  className="rounded px-2 py-0.5 text-xs text-[var(--ink-muted)] hover:bg-[var(--bg-hover)]"
                  onClick={() => setTracks((p) => toggleSolo(p, t.id))}
                >
                  {t.solo ? "Unsolo" : "Solo"}
                </button>
                <label className="flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                  Vol
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={t.volume}
                    onChange={(e) =>
                      setTracks((p) =>
                        setTrackVolume(p, t.id, Number(e.target.value)),
                      )
                    }
                  />
                </label>
                <span className="text-[10px] text-[var(--ink-muted)]">
                  {t.clips.length} clip{t.clips.length === 1 ? "" : "s"}
                </span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {takes.slice(0, 8).map((t) => (
              <Button
                key={t.id}
                size="sm"
                variant="outline"
                onClick={() => assignTakeToLead(t.id)}
              >
                Lead ← {t.name}
              </Button>
            ))}
          </div>

          <div>
            <div className="panel-title text-sm">Vocal FX preset</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {EFFECTS_PRESET_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPreset(id)}
                  className={
                    preset === id
                      ? "rounded-md bg-[var(--amber-soft)] px-2 py-1 text-xs text-[var(--amber)]"
                      : "rounded-md bg-[var(--bg-elevated)] px-2 py-1 text-xs text-[var(--ink-muted)]"
                  }
                >
                  {id}
                </button>
              ))}
              <Button size="sm" variant="outline" onClick={() => void previewFx()}>
                Preview FX
              </Button>
            </div>
          </div>

          <div>
            <div className="panel-title text-sm">Real take comp (bars 1–8)</div>
            <p className="text-xs text-[var(--ink-muted)]">
              Pick a take per bar, then export a crossfaded WAV composite.
            </p>
            <div className="mt-2 space-y-1">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((bar) => (
                <div key={bar} className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="w-14 font-mono text-[var(--ink-muted)]">
                    Bar {bar + 1}
                  </span>
                  {takes.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        setCompMap((s) => ({ ...s, [bar]: t.id }))
                      }
                      className={
                        compMap[bar] === t.id
                          ? "rounded bg-[var(--amber-soft)] px-2 py-0.5 text-[var(--amber)]"
                          : "rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[var(--ink-muted)]"
                      }
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              ))}
            </div>
            <Button
              className="mt-3 bg-[var(--amber)] text-[var(--primary-foreground)]"
              disabled={busy || takes.length === 0}
              onClick={() => void renderComp()}
            >
              {busy ? "Rendering…" : "Export audio comp"}
            </Button>
          </div>
          {note && (
            <p className="text-xs font-medium text-[var(--amber)]">{note}</p>
          )}
        </div>
      </ProGate>
      <UpgradeModal
        feature="multitrack"
        open={upgrade}
        onClose={() => setUpgrade(false)}
      />
    </>
  );
}
