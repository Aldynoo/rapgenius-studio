# RapGenius AI Studio — Complete Deep Dive

This document describes **exactly** what the app is, what every screen does, when each system runs, how the algorithms work, what is persisted where, what was removed, and which source file owns each behavior.

Last reviewed against the codebase on the current `main` branch.

---

## 0. One-sentence product definition

RapGenius AI Studio is a **local-first, in-browser rap coaching studio**: you upload an instrumental, write/pack lyrics against a style, see rule-based coaching flags and breath marks, record vocal takes over the beat, and export those takes as **WAV or MP3** to a folder you choose.

It does **not** call a cloud LLM to “score your talent.” Coaching is deterministic code (syllables, density, fillers, rhyme fingerprints, onset BPM).

---

## 1. How to run it

| Item | Value |
|------|--------|
| Package name | `rapgenius-ai-studio` (`package.json`) |
| Dev command | `npm run dev` |
| Predev hook | `scripts/ensure-deps.js` — auto `npm install` if `node_modules` missing |
| Bind | `127.0.0.1:43127` (intentionally uncommon port) |
| Prod build | `npm run build` then `npm start` (same host/port) |
| Entry route | `/` → `src/app/page.tsx` → `<StudioAppShell />` |

Stack: **Next.js 15.5**, **React 19**, **TypeScript**, **Tailwind CSS 4**, **Zustand**, **Web Audio API**, **IndexedDB**, **syllable**, **lamejs** (MP3 encode).

---

## 2. Application shell & navigation

### 2.1 Boot path

1. `src/app/layout.tsx` — root HTML, fonts/metadata, global CSS.
2. `src/app/page.tsx` — mounts `StudioAppShell`.
3. `src/components/studio/app-shell.tsx` — layout:
   - Desktop: left `StudioSidebar`
   - Mobile: hamburger drawer + fixed `MobileBottomNav` + “More” sheet
   - Header shows active project name + current section label
   - Main area switches on `section`

### 2.2 Sections that exist today

Defined in `src/lib/project-store.ts` as `StudioSection`:

| ID | UI label | Component file |
|----|----------|----------------|
| `dashboard` | Dashboard | `dashboard.tsx` |
| `projects` | My Projects | `projects.tsx` |
| `beat` | Beat Analyzer | `beat-analyzer.tsx` |
| `lyrics` | Lyric Studio | `lyric-studio.tsx` |
| `record` | Recording Studio | `recording-studio.tsx` |
| `history` | Performance History | `history.tsx` |
| `settings` | Settings | `settings.tsx` |

Nav list: `src/components/studio/nav-items.ts`.

Mobile primary tabs (`MOBILE_PRIMARY`): Dashboard, Beat, Lyrics, Record, History. Projects + Settings live under **More**.

### 2.3 Legacy section remapping

If persisted state still has a deleted section id, `app-shell.tsx` remaps on load:

| Old id | Goes to |
|--------|---------|
| `breath` | `lyrics` |
| `flow` | `lyrics` |
| `practice` | `lyrics` |
| `legendary` | `lyrics` |

### 2.4 Removed product surfaces (no longer in nav)

- Flow Coach page (`flow-coach.tsx` deleted)
- Breath Coach page (`breath-coach.tsx` deleted)
- Practice Center (`practice-center.tsx` deleted)
- Legendary Flow Lab page (`legendary-lab.tsx` deleted)
- “Not simulated” footers (`planned.tsx` deleted)

**Still used under the hood for Lyric Studio packing/placement:**
- `lib/coach/legend-cadence.ts` (era styles + word→beat assignment)
- `lib/coach/flow-variants.ts` (non-era flow placements)
- `lib/coach/murmur.ts` (used by legend cadence scheduling / former guides)
- `lib/coach/breath.ts` (breath chips inside Lyric Studio)

---

## 3. Global state — what lives where, when it updates

**File:** `src/lib/project-store.ts`  
**Zustand store:** `useStudio`  
**Persist middleware name:** `rapgenius-studio-v1`

### 3.1 What is written to localStorage (survives refresh)

Only this slice (via `partialize`):

- `projects[]`
- `activeProjectId`
- `section`

Each `RapProject` contains:

| Field | Meaning |
|-------|---------|
| `id` | `p_<time36>_<rand>` |
| `name` | Display name |
| `updatedAt` | ms timestamp, bumped on `updateActive` |
| `lyrics` | Full multi-line lyric text (one bar per line after packing) |
| `lyricBars` | Typed array exists on model; UI mostly uses `lyrics` string |
| `beatFileName` | Last uploaded beat filename (string only — not the audio) |
| `bpmOverride` | Manual BPM from Beat Analyzer Apply |
| `notes` | Free notes field (project model) |
| `lyricStyleId` | Selected pack/placement style (`auto`, flow ids, or era ids) |

### 3.2 What stays in memory only (lost on refresh)

- `beatBuffer: AudioBuffer`
- `beatAnalysis: BeatAnalysis` (BPM, peaks, beatTimes, barTimes, etc.)
- `beatObjectUrl` (blob URL for `<audio>` playback)

**Implication:** after reload you keep lyrics/projects, but you must **re-upload the beat** for waveform, recording backing track, and capacity meters.

### 3.3 Takes (hybrid)

| Layer | Technology | Survives refresh? |
|-------|------------|-------------------|
| Blob + meta | IndexedDB `rapgenius-takes-v1` / store `takes` | Yes |
| Playable `objectUrl` | Created on hydrate / add | Rebuilt from IndexedDB |
| In-memory `takes[]` list | Zustand (not in localStorage partialize) | Rehydrated via `hydrateTakes()` |

Recording Studio calls `hydrateTakes()` on mount if `takesHydrated === false`.

### 3.4 Store actions (when they fire)

| Action | When |
|--------|------|
| `createProject(name?)` | New project; also auto when uploading a beat with no active project, or first lyric edit |
| `setActiveProject(id)` | User opens a project |
| `updateActive(patch)` | Lyrics/style/BPM override/notes/beatFileName changes |
| `deleteProject(id)` | Projects screen |
| `setBeat(buffer, analysis, url)` | After successful decode+analyze; revokes previous object URL; sets `beatFileName` on active project |
| `clearBeat()` | Clears beat trio + revokes URL |
| `addTakeFromBlob(blob, name?)` | After MediaRecorder stop |
| `renameTake` / `deleteTake` / `clearTakes` | Take list UI |
| `hydrateTakes` | First entry to Recording Studio (or whenever called) |

`nextRapName()`: scans existing take names matching `/^rap\s+(\d+)$/i` and picks max+1, else `Rap {count+1}`.

---

## 4. Dashboard

**File:** `src/components/studio/dashboard.tsx`

### What you see

1. Hero: brand “RapGenius AI Studio”, pitch, two CTAs:
   - **Start with a beat** → ensures a project exists → `setSection("beat")`
   - **Open Lyric Studio** → `setSection("lyrics")`
2. **Session status** cards: active project name, beat summary (filename · BPM · confidence %) or “No instrumental loaded”, saved project count.
3. **Workflow** cards (clickable): Upload a beat → Write lyrics → Record takes.

### When it updates

Purely reactive to Zustand: whenever `projects`, `activeProject`, or `beatAnalysis` change.

---

## 5. My Projects

**File:** `src/components/studio/projects.tsx`

### Functions

- Name input + **Create project** → `createProject` → jump to Beat Analyzer
- List all projects; highlight active
- **Open** → `setActiveProject` + go to lyrics (or workflow as coded)
- **Delete** → `deleteProject` (does not delete IndexedDB takes belonging to that project id — takes remain in DB)

### Persistence note

Creating/editing projects updates localStorage immediately via Zustand persist.

---

## 6. Beat Analyzer — full pipeline

**UI:** `src/components/studio/beat-analyzer.tsx`  
**Engine:** `src/lib/audio/bpm.ts`  
**Waveform:** `src/components/studio/waveform.tsx`  
**Demo file:** `public/demo-beat-90bpm.wav`

### 6.1 User actions

1. **Drop/choose instrumental** — accepts `audio/mpeg`, `audio/wav`, `.mp3`, `.wav`
2. **Load demo beat (90 BPM)** — `fetch("/demo-beat-90bpm.wav")` → File → same `onFile` path
3. **Play / Pause** — hidden `<audio>` bound to `beatObjectUrl`
4. **Manual BPM** — type value → **Apply** (range 40–240)
5. **Half-time ON/OFF** — display-only feel toggle (`displayBpm = bpm/2`); does **not** rewrite the stored grid in current code (copy still mentions Flow Coach double-time)

### 6.2 What happens on upload (`onFile`) — step by step

1. Clear error; set `busy=true`
2. If no `activeProjectId`, `createProject(filenameWithoutExt)`
3. `decodeAudioFile(file)`:
   - New `AudioContext`
   - `file.arrayBuffer()` → `decodeAudioData`
   - Close context
4. `analyzeBeatBuffer(buf, file.name)` (see algorithm below)
5. `URL.createObjectURL(file)`
6. `setBeat(buf, result, url)` → global store + `beatFileName` on project
7. Reset progress/playing; `busy=false`

### 6.3 BPM / grid algorithm (`analyzeBeatBuffer`)

**Goal:** Deterministic tempo + beat grid from channel 0 samples.

#### A. Onset envelope (`downsampleEnvelope`)

- Hop ≈ `sampleRate / 100` (~10 ms frames)
- Per hop: mean absolute amplitude → envelope
- Half-wave rectified difference: `onset[i] = max(0, env[i]-env[i-1])`
- `envRate = sampleRate / hop` (frames per second)

#### B. Tempo via autocorrelation (`autocorrelate`)

- Search lag range corresponding to **70–180 BPM**
- For each lag: normalized correlation of onset with itself shifted by lag
- Reweight scores toward hip-hop centers:
  - Gaussian bump around **90 BPM** (weight 0.15)
  - Gaussian bump around **140 BPM** (weight 0.1)
- Post-snap: if bpm > 160 → `/2`; if < 70 → `*2`; then `Math.round`
- Confidence clamped to `[0.25, 0.95]` from correlation score

#### C. Beat times

- Interval = `60 / bpm`
- Find strongest onset in first ~2 seconds → `offset`
- Emit `beatTimes` from offset to duration
- `barTimes` = every 4th beat (`i % 4 === 0`)

#### D. Waveform peaks (`buildPeaks`)

- Split channel into ~1800 buckets
- Peak abs sample per bucket, normalize to 0–1
- Drawn by `WaveformCanvas` with amber beat markers + playhead progress

### 6.4 Manual BPM Apply

Rebuilds `beatTimes`/`barTimes` from first existing offset using new interval; caps confidence at `min(old, 0.7)`; writes `bpmOverride` on active project.

### 6.5 Downstream consumers of beat analysis

| Consumer | Uses |
|----------|------|
| Lyric Studio capacity meters | `durationSec`, `barTimes.length`, BPM |
| Lyric Studio breaths | BPM (bar duration) |
| Lyric Studio era placement timing | BPM |
| Recording Studio | Beat URL as backing track + waveform; BPM for count-in |
| Dashboard status | filename, BPM, confidence |

---

## 7. Lyric Studio — every subsystem

**UI:** `src/components/studio/lyric-studio.tsx`

This is the densest screen. It re-runs analysis **reactively** whenever `lyrics`, `lyricStyleId`, or BPM inputs change (via `useMemo`).

### 7.1 BPM used for lyrics

```
project.bpmOverride || beatAnalysis.bpm || 90
```

### 7.2 Style picker

Styles come from `ALL_STYLE_OPTIONS` in `lib/coach/lyric-layout.ts`, grouped horizontally:

#### General
| ID | Label | Target syl/bar |
|----|-------|----------------|
| `auto` | Auto balance | 10–14 |

#### Flow Coach group (packing/placement modes; page removed)
| ID | Label | Target |
|----|-------|--------|
| `original` | Original / even | 10–14 |
| `rhythmic` | Better rhythmic fit | 9–13 |
| `aggressive` | Aggressive / punchy | 7–11 |
| `laidback` | Laid-back / space | 6–10 |
| `doubletime` | Double-time | 14–18 |
| `triplet` | Triplet roll | 9–15 |

#### Inspired artists (2 eras each) from `ARTIST_LABS`
| Artist group | Era IDs | Targets (approx) |
|--------------|---------|------------------|
| Tupac-inspired | `pac-street`, `pac-emotion` | 9–13, 8–12 |
| Eminem-inspired | `em-technical`, `em-raw` | 14–18, 9–13 |
| Biggie-inspired | `big-pocket`, `big-smooth` | 7–11, 8–12 |
| Nas-inspired | `nas-detail`, `nas-punch` | 10–14, 9–13 |
| Kendrick-inspired | `kdot-story`, `kdot-dynamic` | 9–13, 10–15 |
| Jay-Z-inspired | `jay-cold`, `jay-punch` | 8–12, 7–11 |

Selecting a chip → `updateActive({ lyricStyleId })`.

Legacy era ids (e.g. `pac-early`) remap via `normalizeProfile()` in `legend-cadence.ts`.

### 7.3 Capacity meters (top row)

| Meter | Formula |
|-------|---------|
| Your bars | `cleanLines.length` + total syllables |
| Beat can hold | Prefer `barTimes.length`; else `floor(durationSec / ((60/bpm)*4))` |
| Room left | `capacity - barCount` (red if negative) |

`beatBarCapacity()` in `lyric-layout.ts`. Without a loaded beat → “—” / prompt to upload.

### 7.4 Paste → Pack pipeline

**UI:** draft textarea (ephemeral React state, **not** persisted) + Pack / Re-pack buttons.

**Engine:** `packLyricsToBars(raw, styleId)`

Algorithm:

1. Flatten all lines to word tokens (`tokenizeLine` per line)
2. Accumulate words into a bar bucket while summing syllables
3. If adding next word would exceed style `hi` → flush current bar first
4. Soft break opportunity when syllable count ≥ midpoint **and**:
   - current token ends with `, ; : — – -`, **or**
   - next word is `and|but|so|then|when|if|cuz|cause|because`
5. Hard flush when syllables ≥ `hi`
6. Special case `triplet`: if last bar ≤ 3 syllables, merge into previous

Result written into `project.lyrics` as newline-separated bars; draft cleared.

**Load example verse** writes a hardcoded 4-bar DEMO string into lyrics.

### 7.5 Bars editor vs Coach view

| Left: Bars textarea | Right: Coach view |
|---------------------|-------------------|
| Source of truth string | Read-only annotation of same lines |
| Edits call `setLyrics` → persist | Red highlight if word has a critique |
| Shows flag count + dominant rhyme name | Breath chips + syllable + demand % + end-rhyme color |

Clicking a word in coach view sets `selectedWord` used to ring-highlight the matching beat cell below (no hover tip panel anymore).

### 7.6 Syllable engine

**File:** `lib/syllables.ts`

- `tokenizeLine`: whitespace split; **keeps slang/punctuation as written**
- `cleanWord`: lowercase, strip edge non-letters except apostrophes (for counting/rhyme only)
- `countSyllables`:
  1. Check `CONTRACTIONS` map (includes hip-hop forms: gonna, wanna, nigga, fuckin’, etc. — **uncensored**)
  2. Else `syllable` npm package
  3. Fallback `ceil(length/3)`

### 7.7 Breath mapping

**File:** `lib/coach/breath.ts` — `analyzeBreathMap(lines, bpm)`

Per bar:

- `barSec = (60/bpm)*4`
- `capacity = barSec * 6.5` (assumed comfortable syll/sec window)
- `demand = min(1, syllables / capacity)`
- `hard` if `demand > 0.85` OR `syllables >= 16`

Mark rules:

| Condition | Marks |
|-----------|-------|
| hard | FULL before bar (`afterWordIndex=-1`); QUICK mid-phrase near half syllables; HIGH DEMAND after last word |
| demand > 0.55 | QUICK before; OPTIONAL mid if ≥6 words |
| sparse (≤6 syl, not first bar) | OPTIONAL after last word |
| else | FULL before (comfortable reset) |

UI chips: FULL / QUICK / OPTIONAL / HIGH DEMAND (CSS classes `breath-*`). Title attribute shows reason string. Demand shown as “breath demand N%”.

### 7.8 Coaching flags (critique)

**File:** `lib/coach/lyric-critique.ts` — `critiqueLyrics(bars, styleId)`

Runs every time lyrics/style change. UI shows up to **40** flags in **All coaching flags**. Options arrays still exist in the engine but are **not shown** in UI (rewrite UX removed).

#### Flag kinds & triggers

| Kind | Title example | Trigger |
|------|---------------|---------|
| `density` | Flow too crowded | syllables > styleHi + 2 |
| `density` | Flow too empty | syllables < styleLo − 2 (and > 0) |
| `filler` | Flow not good enough | word in FILLERS set (just, like, really, very, basically, literally, actually, kinda, sorta, um, uh, youknow, y'know) |
| `repeat` | Wordplay not good enough | same cleaned word (≥3 chars) twice in one bar |
| `punchline` | Punchline too weak | last word in WEAK_ENDS or 1-syllable ≤2 letters |
| `rhyme` | Rhyme not locked | bar has neighbors; end rhyme key matches neither prev nor next |
| `wordplay` | Wordplay not good enough | cliché regex: “in the game”, “on the grind”, “rags to riches”, “money on my mind” |
| `flow` | Flow not good enough | streak of 5+ tiny words (1 syl and ≤4 letters) |
| `repeat` | Echo without purpose | word (≥4 chars) also in previous bar |

Each flag has `barIndex`, `wordIndex`, `tip`. Coach view paints that word red.

### 7.9 Rhyme coloring

**Files:** `lib/rhyme-words.ts`, `lib/rhyme.ts`, `lib/rhyme-colors.ts`

- End-word fingerprint: strip light suffixes, take last ~3 letters with a few orthographic normalizations (`igh`→`i`, etc.)
- Assign letters A, B, C… to unique keys
- Only color families that appear **≥2 times** (`activeRhymeKeys`)
- Coach view shows “end X” chip + colors the end word
- Dominant pattern named (Couplets AABB, Alternating ABAB, etc.) under bars editor footer

### 7.10 Beat placement grid

**File:** `placeBarsOnBeats` in `lyric-layout.ts`

For each bar (shows first 16):

**If era style:**
- `scheduleLegendCadence(text, bpm, profile)`
- Uses `assignWordsToBeats(n, beatWeights)`:
  - **≥4 words:** every beat 1–4 gets ≥1 word first, then remaining distributed by weight deficit (prevents empty clap lanes)
  - **1 word:** beat 1
  - **2 words:** beats 1 and 3
  - **3 words:** beats 1, 2, 3
- Era weights differ (e.g. pac-street `[1.3,1.0,1.3,1.0]`, big-pocket clap-heavy `[1.0,1.3,1.0,1.3]`, em-raw kick-heavy `[1.5,0.9,1.5,0.9]`)
- Some eras add lag (behind pocket) and emphasis styles for murmur guides

**If flow/auto style:**
- `generateFlowVariants(text)` from `flow-variants.ts`
- Pick variant matching style id (auto → `original`)
- Place words per that variant’s beat map

Grid cells labeled `1 kick / 2 clap / 3 kick / 4 clap`. Syllable count color: red over target, yellow under, amber OK.

---

## 8. Recording Studio — full pipeline

**UI:** `src/components/studio/recording-studio.tsx`  
**DB:** `lib/audio/takes-db.ts`  
**Export:** `lib/audio/export-audio.ts`

### 8.1 On enter

`hydrateTakes()` loads IndexedDB rows → object URLs → sorted newest first.

### 8.2 Arm microphone

`getUserMedia({ audio: { echoCancellation:false, noiseSuppression:false, autoGainControl:false } })`

- Stream kept in `streamRef`
- `AudioContext` + `AnalyserNode` (fftSize 2048)
- RAF loop: RMS of time-domain → `level` (0–1) → green meter width `level*280%`

Permission states: `unknown` | `ok` | `denied`.

### 8.3 Record sequence (`startRec`)

1. Ensure mic armed
2. `counting=true`
3. **Count-in:** 4 square-wave clicks at `60/bpm` intervals (beat 1 = 1000 Hz, others 700 Hz), wait full 4 beats
4. `counting=false`
5. New `MediaRecorder(stream)` — browser default mime (often `audio/webm;codecs=opus`)
6. Collect `dataavailable` chunks
7. On start: timestamp; if beat loaded, play beat from 0 at `beatVol`
8. UI shows Stop

### 8.4 Stop

- `mediaRecorder.stop()`
- Build `Blob` from chunks
- `durationSec ≈ now - start`
- `addTakeFromBlob(blob, nextName || auto Rap N)` → IndexedDB + list
- Patch `durationSec` onto that take in Zustand
- Clear next name; pause beat

### 8.5 Take list actions

| Control | Behavior |
|---------|----------|
| Play/Pause | Shared `Audio` element; toggles `playingTake` |
| Rename | Inline form → `renameTake` → IndexedDB meta update |
| **Save as** | See export below |
| Delete | Confirm → revoke URL + delete IndexedDB + clear from comps |

### 8.6 Format dropdown + Save as

Header control: `exportFormat` = `wav` | `mp3` (default wav).

Per take **Save as**:

1. Load blob from IndexedDB (`getTakeBlob`) or fetch `objectUrl`
2. `saveAudioAs({ blob, fileName, format })`:
   - Decode with Web Audio
   - **WAV:** 16-bit PCM interleaved, standard 44-byte RIFF header
   - **MP3:** mix to mono → Int16 → `lamejs.Mp3Encoder(1, sampleRate, 128)` in 1152-sample blocks
   - Prefer **File System Access API** `showSaveFilePicker` (user picks folder/name)
   - On cancel (`AbortError`): do nothing
   - Else fallback: programmatic `<a download>`
3. Status note under the list (“Saved … as WAV” / “Downloaded …”)

### 8.7 Best bar selector (comp)

Manual UI for bars 0–7: tap which take “wins” each bar. Builds a text “Comp map” summary only — **does not splice audio**.

### 8.8 Cleanup on unmount

Cancel meter RAF; stop mic tracks; close AudioContext.

---

## 9. Performance History

**File:** `history.tsx`

- Shows six metric cards always as `—` / “Needs aligned vocal take”
- Session activity: project count + take count
- **No real scoring pipeline yet** (would need STT word timestamps vs beat grid)

---

## 10. Settings

**File:** `settings.tsx`

Read-only rows: theme, Web Audio analysis, localStorage projects, takes note, censorship off.

**Accuracy note:** Settings text says takes are session-only; actual implementation **persists takes in IndexedDB**. Prefer the store/takes-db behavior as source of truth.

---

## 11. Shared visual / UI primitives

| Piece | Path |
|-------|------|
| Buttons/inputs/tabs/etc. | `src/components/ui/*` (shadcn-style) |
| Waveform | `waveform.tsx` — peaks polyline + beat lines + progress |
| Theme tokens | `src/app/globals.css` (`--amber`, `--bg-deep`, breath chip classes, panels) |
| `cn()` | `lib/utils.ts` |

Phone-first padding: main content `pb-[calc(4.75rem+safe-area)]` so bottom nav doesn’t cover actions.

---

## 12. Leftover / unused-by-UI libraries (still in tree)

These files support packing or older flows; no dedicated screen:

| File | Role |
|------|------|
| `lib/coach/murmur.ts` | Kick–clap + formant murmur guide audio |
| `lib/coach/flow-variants.ts` | Six placement algorithms for non-era styles |
| `lib/coach/feedback.ts` | Coach notes builder (was Flow Coach) |
| `lib/coach/emphasis.ts` | Emphasis tips |
| `lib/beats.ts` | Subdivision / breath-slot math for older beat grids |
| `lib/flow.ts` | Flow summary / beginner tips |
| `lib/sync.ts` | Synced lyric timestamp parsing helpers |

Safe to treat as internal engines / future hooks unless you delete them intentionally.

---

## 13. End-to-end user journeys (timing)

### Journey A — first session

1. Open app → Dashboard (`section` default or persisted)
2. Create project or click Start with a beat
3. Upload MP3/WAV → analyze (~instant to few seconds depending on file) → grid appears
4. Go Lyrics → pick style → paste → Pack → edit bars → read flags/breaths/placement
5. Go Record → Enable mic → Record (4-beat count-in) → Stop → take appears
6. Choose WAV/MP3 → Save as → pick disk location
7. Optional: History for counts

### Journey B — return later (same browser)

1. Projects + lyrics + style + section restore from localStorage
2. Takes restore from IndexedDB when opening Record
3. Beat must be re-uploaded for backing track / capacity / waveform

### Journey C — lyrics only (no beat)

- Packing, critique, rhyme, breaths still work (BPM defaults 90)
- Capacity meters show “—”
- Recording works without beat (no backing track / shorter waveform panel)

---

## 14. What the app explicitly does NOT do

- Cloud LLM rewrite coaching in the UI (options exist in critique engine but are hidden)
- Voice cloning or copyrighted lyric playback as “legend voices”
- Automatic performance scores / STT alignment
- Persisting beat audio files across reload
- Multi-device sync / accounts
- Auto-comp export from the bar picker
- Server-side processing of your audio (all client-side)

---

## 15. Master file map (ownership)

```
src/app/
  page.tsx                 # mounts shell
  layout.tsx               # document shell
  globals.css              # design tokens

src/components/studio/
  app-shell.tsx            # section switch + remaps + chrome
  nav-items.ts             # nav config
  sidebar.tsx / mobile-nav.tsx
  dashboard.tsx
  projects.tsx
  beat-analyzer.tsx
  lyric-studio.tsx
  recording-studio.tsx
  history.tsx
  settings.tsx
  waveform.tsx

src/lib/
  project-store.ts         # Zustand + persist + take orchestration
  syllables.ts
  rhyme.ts / rhyme-words.ts / rhyme-colors.ts
  audio/bpm.ts
  audio/takes-db.ts
  audio/export-audio.ts
  coach/lyric-layout.ts
  coach/lyric-critique.ts
  coach/breath.ts
  coach/legend-cadence.ts
  coach/flow-variants.ts
  coach/murmur.ts
  …

public/demo-beat-90bpm.wav
docs/APP_DEEP_DIVE.md      # this document
```

---

## 16. Mental model (for contributors)

1. **Beat** = timebase (BPM, duration, grid, backing track URL)
2. **Project.lyrics + lyricStyleId** = text + packing policy (persisted)
3. **Critique/breath/rhyme/placement** = pure functions of lyrics+style+BPM (ephemeral derived UI)
4. **Takes** = recorded blobs in IndexedDB; export converts on demand

If a feature “disappears on refresh,” check whether it was only in memory (`beatBuffer`) or only in React state (`draft` paste box, `compSelection`, `halfTime`, `exportFormat`).
