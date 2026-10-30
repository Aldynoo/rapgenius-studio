# RapGenius AI Studio

Commercial-grade AI rap coach & performance lab: upload an instrumental, write lyrics, audition better flows (**Show Me How To Flow**), map breaths, and record takes — with analysis grounded in Web Audio + lyric engines, not invented scores.

## Run locally

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:43127](http://127.0.0.1:43127).

## What’s real in this build

| Area | Behavior |
|------|----------|
| **Beat Analyzer** | MP3/WAV decode, onset-envelope BPM (autocorrelation), waveform + beat grid, manual BPM, half-time feel |
| **Lyric Studio** | Bars, syllables (uncensored slang dictionary), rhyme colors, beat-bucket preview, emphasis tips |
| **Flow Coach** | Six placements per bar + A/B compare + synthetic click/tone audition guides |
| **Breath Coach** | Full / quick / optional / high-demand markers from density vs BPM |
| **Recording** | Mic meter, 4-beat count-in, beat under vocals, take list, manual best-bar picker |
| **Legendary Lab / Practice** | Technical drills (no copyrighted lyrics or voice clones) |
| **Projects** | localStorage for lyrics/metadata; audio stays in-session |

## Marked planned (honest)

Word-level STT alignment, automatic performance scores, FX/EQ export, and adaptive history scoring are labeled **Planned / Not simulated** in the UI until those pipelines exist. LLM coaching will interpret measurements — it will not invent milliseconds.

## Stack

Next.js 15 · TypeScript · Tailwind CSS 4 · Web Audio API · Zustand · syllable

## Windows (WSL)

```bash
wsl
cd /mnt/c/path/to/repo
npm install && npm run dev
```
