# FlowBar

Paste a YouTube link → detect the song → fetch lyrics → **learn** how the bars, breath, rhyme, and flow work so you can write your own.

## Features

- **YouTube embed** with Play / Pause / Stop / Restart (plus open-on-YouTube fallback)
- **Song detect** from the video title (oEmbed) + lyrics from [LRCLIB](https://lrclib.net)
- **Beat grid**: Beat 1–4 + Syllables, with `1` · `1 &` · `1 & a` · `1 e & a`
- **Breath room** on every open 16th (`e`, `&`, `a`) or full empty beat — marked in sky blue
- **Colored rhymes** on end-words + letter badges
- **Named rhyme schemes** (Couplets AABB, Alternating ABAB, …) with plain-English lessons
- **Flow drills** so beginners can practice pockets
- **Re-analyze safely** — a new link won’t reuse the previous song’s artist/title/lyrics
- **CSV export** for spreadsheet study
- **Demo lesson** with metronome when you don’t have a link yet

## Run locally

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:43127](http://127.0.0.1:43127).

## Tips

1. Paste a YouTube URL → **Detect & analyze**.
2. Open **Rhyme & flow lesson** to see what AABB / ABAB actually means and how to write them.
3. Use **Fix artist / title / paste lyrics manually** only when auto-detect misses — manual fields are ignored unless that panel is open.
4. Sky-blue chips in the grid are places to inhale.
