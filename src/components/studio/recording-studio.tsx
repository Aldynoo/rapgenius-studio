"use client";

import { useEffect, useRef, useState } from "react";
import { getTakeBlob, useStudio } from "@/lib/project-store";
import { WaveformCanvas } from "@/components/studio/waveform";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  type ExportFormat,
  saveAudioAs,
} from "@/lib/audio/export-audio";
import { ProRecordingPanel } from "@/components/studio/pro-recording-panel";
import {
  assembleRecoveryBlob,
  clearRecovery,
  listRecoveries,
  saveRecoveryChunk,
  type RecoverySessionSummary,
} from "@/lib/audio/recording-recovery";
import {
  Mic,
  Square,
  Play,
  Pause,
  Circle,
  Trash2,
  Pencil,
  FolderOpen,
  Loader2,
} from "lucide-react";
import { useCanUse } from "@/lib/billing/entitlements";
import { UpgradeModal } from "@/components/studio/upgrade-modal";

export function RecordingStudioView() {
  const analysis = useStudio((s) => s.beatAnalysis);
  const beatUrl = useStudio((s) => s.beatObjectUrl);
  const takes = useStudio((s) => s.takes);
  const takesHydrated = useStudio((s) => s.takesHydrated);
  const hydrateTakes = useStudio((s) => s.hydrateTakes);
  const addTakeFromBlob = useStudio((s) => s.addTakeFromBlob);
  const renameTake = useStudio((s) => s.renameTake);
  const deleteTake = useStudio((s) => s.deleteTake);

  const [permission, setPermission] = useState<"unknown" | "ok" | "denied">(
    "unknown",
  );
  const [recording, setRecording] = useState(false);
  const [counting, setCounting] = useState(false);
  const [level, setLevel] = useState(0);
  const [beatVol, setBeatVol] = useState(0.7);
  const [playingTake, setPlayingTake] = useState<string | null>(null);
  const [compSelection, setCompSelection] = useState<Record<number, string>>(
    {},
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [nextName, setNextName] = useState("");
  const [exportFormat, setExportFormat] = useState<ExportFormat>("wav");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [saveNote, setSaveNote] = useState<string | null>(null);
  const [recoveryNote, setRecoveryNote] = useState<string | null>(null);
  const [recoveries, setRecoveries] = useState<RecoverySessionSummary[]>([]);
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [showRecoveryUpgrade, setShowRecoveryUpgrade] = useState(false);
  const canRecover = useCanUse("recordingRecovery");
  const recoverySessionRef = useRef<string | null>(null);

  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const beatAudioRef = useRef<HTMLAudioElement | null>(null);
  const takeAudioRef = useRef<HTMLAudioElement | null>(null);
  const meterRaf = useRef(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const recStartedAt = useRef(0);

  useEffect(() => {
    if (!takesHydrated) void hydrateTakes();
  }, [takesHydrated, hydrateTakes]);

  const refreshRecoveries = () => {
    void listRecoveries()
      .then((rows) => {
        setRecoveries(rows);
        if (!rows.length) setRecoveryNote(null);
        else if (!canRecover) {
          setRecoveryNote(
            `${rows.length} interrupted recording(s) found — unlock Pro to restore.`,
          );
        } else {
          setRecoveryNote(
            `${rows.length} interrupted recording(s) ready to restore.`,
          );
        }
      })
      .catch(() => undefined);
  };

  useEffect(() => {
    refreshRecoveries();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount + plan change
  }, [canRecover]);

  const restoreRecovery = async (sessionId: string) => {
    if (!canRecover) {
      setShowRecoveryUpgrade(true);
      return;
    }
    setRecoveryBusy(true);
    setRecoveryNote(null);
    try {
      const blob = await assembleRecoveryBlob(sessionId);
      if (!blob || blob.size < 64) {
        throw new Error("Recovery data was empty or too short");
      }
      const name =
        recoveries.find((r) => r.sessionId === sessionId)?.meta?.takeName ||
        `Recovered ${new Date().toLocaleTimeString()}`;
      await addTakeFromBlob(blob, String(name));
      await clearRecovery(sessionId);
      setRecoveryNote(`Restored “${name}” into takes.`);
      refreshRecoveries();
    } catch (e) {
      setRecoveryNote(
        e instanceof Error ? e.message : "Could not restore recording",
      );
    } finally {
      setRecoveryBusy(false);
    }
  };

  const discardRecovery = async (sessionId: string) => {
    setRecoveryBusy(true);
    try {
      await clearRecovery(sessionId);
      refreshRecoveries();
      setRecoveryNote("Discarded interrupted session.");
    } finally {
      setRecoveryBusy(false);
    }
  };

  useEffect(() => {
    return () => {
      cancelAnimationFrame(meterRaf.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      void audioCtxRef.current?.close();
    };
  }, []);

  const armMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      streamRef.current = stream;
      setPermission("ok");
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      const loop = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        setLevel(Math.sqrt(sum / data.length));
        meterRaf.current = requestAnimationFrame(loop);
      };
      loop();
    } catch {
      setPermission("denied");
    }
  };

  const countInClicks = async () => {
    const ctx = audioCtxRef.current || new AudioContext();
    audioCtxRef.current = ctx;
    const bpm = analysis?.bpm || 90;
    const interval = 60 / bpm;
    const now = ctx.currentTime + 0.05;
    for (let i = 0; i < 4; i++) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = i === 0 ? 1000 : 700;
      o.type = "square";
      g.gain.value = 0.07;
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * interval + 0.05);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now + i * interval);
      o.stop(now + i * interval + 0.06);
    }
    await new Promise((r) => setTimeout(r, 4 * interval * 1000));
  };

  const startRec = async () => {
    if (!streamRef.current) await armMic();
    if (!streamRef.current) return;
    setCounting(true);
    await countInClicks();
    setCounting(false);

    chunksRef.current = [];
    const sessionId = `rec_${Date.now().toString(36)}`;
    recoverySessionRef.current = sessionId;
    const rec = new MediaRecorder(streamRef.current);
    mediaRef.current = rec;
    rec.ondataavailable = (e) => {
      if (e.data.size) {
        chunksRef.current.push(e.data);
        if (canRecover) {
          void saveRecoveryChunk(sessionId, e.data, {
            createdAt: Date.now(),
            mime: rec.mimeType || "audio/webm",
            takeName: nextName.trim() || undefined,
          }).catch(() => undefined);
        }
      }
    };
    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, {
        type: rec.mimeType || "audio/webm",
      });
      const durationSec = (Date.now() - recStartedAt.current) / 1000;
      void addTakeFromBlob(blob, nextName.trim() || undefined).then((t) => {
        useStudio.setState((s) => ({
          takes: s.takes.map((x) =>
            x.id === t.id ? { ...x, durationSec } : x,
          ),
        }));
      });
      if (canRecover && recoverySessionRef.current) {
        void clearRecovery(recoverySessionRef.current).catch(() => undefined);
      }
      recoverySessionRef.current = null;
      setNextName("");
      setRecording(false);
      beatAudioRef.current?.pause();
    };
    recStartedAt.current = Date.now();
    rec.start(canRecover ? 2000 : undefined);
    setRecording(true);
    if (beatUrl && beatAudioRef.current) {
      beatAudioRef.current.currentTime = 0;
      beatAudioRef.current.volume = beatVol;
      void beatAudioRef.current.play();
    }
  };

  const stopRec = () => {
    mediaRef.current?.stop();
  };

  const saveTakeAs = async (takeId: string, takeName: string) => {
    setSavingId(takeId);
    setSaveNote(null);
    try {
      let blob = await getTakeBlob(takeId);
      if (!blob) {
        const take = takes.find((t) => t.id === takeId);
        if (take?.objectUrl) {
          blob = await (await fetch(take.objectUrl)).blob();
        }
      }
      if (!blob) throw new Error("Take audio missing");
      const result = await saveAudioAs({
        blob,
        fileName: takeName,
        format: exportFormat,
      });
      setSaveNote(
        result === "saved"
          ? `Saved “${takeName}” as ${exportFormat.toUpperCase()}`
          : `Downloaded “${takeName}.${exportFormat}”`,
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setSaveNote(null);
      } else {
        setSaveNote(
          err instanceof Error ? err.message : "Could not save take",
        );
      }
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="panel-title text-2xl">Recording Studio</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Takes keep in this browser as{" "}
          <strong className="text-[var(--ink)]">Rap 1</strong>,{" "}
          <strong className="text-[var(--ink)]">Rap 2</strong>… Use{" "}
          <strong className="text-[var(--ink)]">Save as</strong> to pick a
          folder and WAV or MP3.
        </p>
      </header>

      <div className="panel space-y-4 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[160px] flex-1">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Next take name
            </label>
            <Input
              value={nextName}
              onChange={(e) => setNextName(e.target.value)}
              placeholder={`Rap ${takes.length + 1} (auto if empty)`}
              className="mt-1 bg-[var(--bg-elevated)]"
            />
          </div>
          {permission !== "ok" ? (
            <Button
              onClick={armMic}
              className="bg-[var(--amber)] text-[var(--primary-foreground)]"
            >
              <Mic className="mr-1.5 h-4 w-4" />
              Enable microphone
            </Button>
          ) : recording ? (
            <Button onClick={stopRec} variant="destructive">
              <Square className="mr-1.5 h-4 w-4" />
              Stop
            </Button>
          ) : (
            <Button
              onClick={startRec}
              disabled={counting}
              className="bg-[var(--red)] text-white hover:bg-[#e04848]"
            >
              <Circle className="mr-1.5 h-4 w-4 fill-current" />
              {counting ? "Count-in…" : "Record"}
            </Button>
          )}
          {permission === "denied" && (
            <span className="text-sm text-[var(--red)]">Mic denied</span>
          )}
        </div>

        <div>
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Input level
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-deep)]">
            <div
              className="h-full rounded-full bg-[var(--green)] transition-[width] duration-75"
              style={{ width: `${Math.min(100, level * 280)}%` }}
            />
          </div>
        </div>

        {analysis && beatUrl && (
          <div>
            <div className="mb-1 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              <span>Instrumental</span>
              <label className="flex items-center gap-2 font-normal normal-case tracking-normal">
                Beat vol
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={beatVol}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setBeatVol(v);
                    if (beatAudioRef.current) beatAudioRef.current.volume = v;
                  }}
                />
              </label>
            </div>
            <WaveformCanvas
              peaks={analysis.peaks}
              beatTimes={analysis.beatTimes}
              durationSec={analysis.durationSec}
              height={72}
            />
            <audio ref={beatAudioRef} src={beatUrl} preload="auto" />
          </div>
        )}
      </div>

      <div className="panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="panel-title text-base">Saved takes</div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
              <span className="font-semibold uppercase tracking-wider">
                Format
              </span>
              <select
                value={exportFormat}
                onChange={(e) =>
                  setExportFormat(e.target.value as ExportFormat)
                }
                className="h-8 rounded-md border border-[var(--line)] bg-[var(--bg-deep)] px-2 text-sm text-[var(--ink)] outline-none focus:border-[var(--amber)]/50"
              >
                <option value="wav">WAV</option>
                <option value="mp3">MP3</option>
              </select>
            </label>
            <span className="text-xs text-[var(--ink-muted)]">
              {takesHydrated ? `${takes.length} saved` : "Loading…"}
            </span>
          </div>
        </div>
        {saveNote && (
          <p className="mt-2 text-xs font-medium text-[var(--amber)]">
            {saveNote}
          </p>
        )}
        {takes.length === 0 && takesHydrated && (
          <p className="mt-2 text-sm text-[var(--ink-muted)]">
            No takes yet. Record your first pass — it will keep the name you set.
          </p>
        )}
        <ul className="mt-3 space-y-2">
          {takes.map((t) => (
            <li
              key={t.id}
              className="flex flex-wrap items-center gap-2 rounded-lg bg-[var(--bg-elevated)] px-3 py-2"
            >
              {editingId === t.id ? (
                <form
                  className="flex flex-1 flex-wrap items-center gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void renameTake(t.id, editName);
                    setEditingId(null);
                  }}
                >
                  <Input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="max-w-xs bg-[var(--bg-deep)]"
                    autoFocus
                  />
                  <Button size="sm" type="submit">
                    Save
                  </Button>
                  <Button
                    size="sm"
                    type="button"
                    variant="ghost"
                    onClick={() => setEditingId(null)}
                  >
                    Cancel
                  </Button>
                </form>
              ) : (
                <>
                  <span className="min-w-[5rem] text-sm font-semibold text-[var(--amber)]">
                    {t.name}
                  </span>
                  <span className="text-[11px] text-[var(--ink-muted)]">
                    {new Date(t.createdAt).toLocaleString("sl-SI", {
                      timeZone: "Europe/Ljubljana",
                      dateStyle: "short",
                      timeStyle: "short",
                    })}{" "}
                    (Europe/Ljubljana)
                    {t.durationSec > 0
                      ? ` · ${t.durationSec.toFixed(1)}s`
                      : ""}
                  </span>
                  {t.objectUrl && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        if (playingTake === t.id) {
                          takeAudioRef.current?.pause();
                          setPlayingTake(null);
                          return;
                        }
                        if (!takeAudioRef.current) {
                          takeAudioRef.current = new Audio();
                        }
                        takeAudioRef.current.src = t.objectUrl!;
                        void takeAudioRef.current.play();
                        setPlayingTake(t.id);
                        takeAudioRef.current.onended = () =>
                          setPlayingTake(null);
                      }}
                    >
                      {playingTake === t.id ? (
                        <Pause className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    title="Rename"
                    onClick={() => {
                      setEditingId(t.id);
                      setEditName(t.name);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    title={`Save as ${exportFormat.toUpperCase()}…`}
                    disabled={savingId === t.id}
                    onClick={() => void saveTakeAs(t.id, t.name)}
                  >
                    {savingId === t.id ? (
                      <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <FolderOpen className="mr-1 h-3.5 w-3.5" />
                    )}
                    Save as
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-[var(--red)] hover:text-[var(--red)]"
                    title="Delete take"
                    onClick={() => {
                      if (
                        window.confirm(`Delete “${t.name}”? This cannot be undone.`)
                      ) {
                        void deleteTake(t.id);
                        setCompSelection((s) => {
                          const next = { ...s };
                          for (const k of Object.keys(next)) {
                            if (next[Number(k)] === t.id) delete next[Number(k)];
                          }
                          return next;
                        });
                      }
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </>
              )}
            </li>
          ))}
        </ul>
      </div>

      {(recoveries.length > 0 || recoveryNote) && (
        <div className="panel space-y-3 p-4">
          <div className="panel-title text-base">Recording recovery</div>
          {recoveryNote && (
            <p className="text-xs text-[var(--amber)]">{recoveryNote}</p>
          )}
          {!canRecover && recoveries.length > 0 && (
            <Button
              size="sm"
              className="bg-[var(--amber)] text-[var(--primary-foreground)]"
              onClick={() => setShowRecoveryUpgrade(true)}
            >
              Unlock Pro to restore
            </Button>
          )}
          {canRecover &&
            recoveries.map((r) => (
              <div
                key={r.sessionId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              >
                <div>
                  <div className="font-medium text-[var(--ink)]">
                    {String(r.meta?.takeName || "Interrupted take")}
                  </div>
                  <div className="text-xs text-[var(--ink-muted)]">
                    {(r.totalBytes / 1024).toFixed(0)} KB ·{" "}
                    {new Date(r.updatedAt).toLocaleString()}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    disabled={recoveryBusy}
                    onClick={() => void restoreRecovery(r.sessionId)}
                  >
                    Restore
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={recoveryBusy}
                    onClick={() => void discardRecovery(r.sessionId)}
                  >
                    Discard
                  </Button>
                </div>
              </div>
            ))}
        </div>
      )}

      <UpgradeModal
        open={showRecoveryUpgrade}
        onClose={() => setShowRecoveryUpgrade(false)}
        feature="recordingRecovery"
      />

      <ProRecordingPanel takes={takes} bpm={analysis?.bpm || 90} />

      <div className="panel p-4">
        <div className="panel-title text-base">Best bar selector (comp)</div>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          Pick which saved take wins each bar for your mental comp map.
        </p>
        <div className="mt-3 space-y-2">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((bar) => (
            <div key={bar} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="w-16 font-mono text-[var(--ink-muted)]">
                Bar {bar + 1}
              </span>
              {takes.length === 0 && (
                <span className="text-xs text-[var(--ink-muted)]">—</span>
              )}
              {takes.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() =>
                    setCompSelection((s) => ({ ...s, [bar]: t.id }))
                  }
                  className={
                    compSelection[bar] === t.id
                      ? "rounded-md bg-[var(--amber-soft)] px-2 py-1 text-[var(--amber)]"
                      : "rounded-md bg-[var(--bg-elevated)] px-2 py-1 text-[var(--ink-muted)]"
                  }
                >
                  {t.name}
                </button>
              ))}
            </div>
          ))}
        </div>
        {Object.keys(compSelection).length > 0 && (
          <div className="mt-3 rounded-lg bg-[var(--bg-deep)] p-3 text-xs leading-relaxed text-[var(--ink-muted)]">
            Comp map:{" "}
            {[0, 1, 2, 3, 4, 5, 6, 7]
              .filter((b) => compSelection[b])
              .map((b) => {
                const name = takes.find((t) => t.id === compSelection[b])?.name;
                return `Bar ${b + 1}→${name}`;
              })
              .join(" · ")}
          </div>
        )}
      </div>

    </div>
  );
}
