# FlowBar

Paste a YouTube link → detect the song → fetch lyrics → map every line onto a **4-beat bar grid** with rhyme scheme, flow scheme, and green **breath room**.

Built for beginner writers who want to *see* how words sit on the beat.

## Features

- **Song detect** from the YouTube title/channel (oEmbed, no API key)
- **Lyrics fetch** via [LRCLIB](https://lrclib.net) (with lyrics.ovh fallback), plus manual paste
- **Player** with Play / Pause / Stop / Restart
- **Beat grid**: Beat 1–4 + Syllables per bar
  - Subdivision labels: `1` · `1 &` · `1 & a` · `1 e & a`
- **Green cells** mark rest/breath room (and how much)
- **Rhyme scheme** (A/B/C…) and **flow scheme** with beginner tips
- **Demo mode** if you just want to explore the grid

## Run locally

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:43127](http://127.0.0.1:43127).

## How to use

1. Paste a YouTube URL and click **Detect & analyze**.
2. If lyrics aren’t found, correct Artist/Title or paste lyrics manually (one line ≈ one bar).
3. Play the track and read the grid while tapping 1-2-3-4.
4. Use green breath cells to plan where you inhale.

## Notes

- Detection is metadata-based (title parsing), not audio fingerprinting — fix Artist/Title if the video name is messy.
- Syllable counts and rhymes are heuristic (great for learning, not studio-perfect).
- YouTube embedding must be allowed for the video in your region/browser.
