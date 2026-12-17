# RapGenius Studio

Local-first rap writing, coaching, and recording studio. Free covers the full creative loop; Pro unlocks professional recording and analysis tools — still on your device, with no cloud required.

## Clone & work on your machine (no Cloud Agent / Premium required)

```bash
git clone https://github.com/Aldynoo/rapgenius-studio.git
cd rapgenius-studio
npm install
npm run dev
```

Open the folder in **Cursor Desktop** (or any editor) as a normal local project. Commit and push with Git to GitHub as usual — that does not need Cursor Premium.

```bash
git add -A
git commit -m "Your message"
git push origin main
```

Dev server: [http://127.0.0.1:43127](http://127.0.0.1:43127).

- Marketing / pricing: `/`
- Studio app: `/app`
- Activate Pro locally: Settings → **Local Pro unlock**, or enter `RG-PRO-LOCAL-UNLOCK` on `/pricing`

## Plans

| | Free | Pro |
|--|------|-----|
| Beat upload + BPM, Lyric Studio, basic coaching, record & export WAV/MP3 | ✓ | ✓ |
| Multitrack, real take comps, vocal FX presets | | ✓ |
| Flow heatmap / advanced analysis | | ✓ |
| `.rgs` project backup & restore | | ✓ |
| Recording crash recovery | | ✓ |

## What’s real in this build

| Area | Behavior |
|------|----------|
| **Beat Analyzer** | MP3/WAV decode, onset BPM, rights confirmation, waveform + beat grid |
| **Lyric Studio** | Descriptive pocket modes (no artist-branded styles), breath chips, coaching flags, Pro flow heatmap |
| **Recording** | Mic meter, count-in, takes in IndexedDB, Save as WAV/MP3, Pro multitrack / comps / FX |
| **Projects** | localStorage metadata; Pro `.rgs` archive with beat + takes |
| **Legal** | `/terms` `/privacy` `/copyright` `/licenses` `/refunds` `/cookies` |

## Stack

Next.js 15.5 · TypeScript · Tailwind CSS 4 · Web Audio API · Zustand · syllable · lamejs (MP3)

See `docs/THIRD_PARTY_LICENSES.md` and `docs/APP_DEEP_DIVE.md`.

## Windows (WSL)

```bash
wsl
cd /mnt/c/path/to/repo
npm install && npm run dev
```
