# FlowBar

Paste a YouTube link → play the song **inside the app** → watch the beat flash → learn how to write in the pocket.

## What you see

- **Embedded YouTube** with Play / Pause / Stop / Restart (time-synced)
- **Yellow pulse** on Beat 1–4 and the little `1 e & a` slots as the song moves
- **Bold** words = strong downbeats
- **Sky BREATH badges** = inhale room (full beat or open `e` / `&` / `a`)
- **Colored words inside the lyrics** = rhymes (same color = they rhyme)
- **Write on beat** tab = drills for straight / roll / bounce pockets

## Run

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:43127](http://127.0.0.1:43127).

## Tips

1. Prefer uploads that allow embedding (official audio / lyric videos work best).
2. When lyrics are synced (LRCLIB), the yellow row follows the song automatically.
3. Tweak **BPM** if the pulse drifts on unsynced tracks.
4. Use **Try demo** to feel the yellow beat flash without a link.
