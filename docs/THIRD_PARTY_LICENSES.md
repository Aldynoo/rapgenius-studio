# Third-party licenses (production)

Audit date: 2026-11-17. Verify again before each commercial release.

| Package | Version | License | Notes |
|---------|---------|---------|--------|
| next | 15.5.29 | MIT | Attribution appreciated |
| react | 19.1.0 | MIT | |
| react-dom | 19.1.0 | MIT | |
| zustand | 5.0.16 | MIT | |
| syllable | 5.0.1 | MIT | |
| lamejs | 1.2.1 | **LGPL-3.0** | See LGPL note below |
| lucide-react | 1.60.0 | ISC | |
| class-variance-authority | 0.7.1 | Apache-2.0 | |
| clsx | 2.1.1 | MIT | |
| tailwind-merge | 3.7.0 | MIT | |
| cn | 0.5.0 | MIT | |
| radix-ui | 1.8.1 | MIT | |
| shadcn | 4.22.1 | MIT | CLI/tooling |
| tw-animate-css | 1.4.0 | MIT | |

## Fonts (next/font Google)

| Font | Use | License |
|------|-----|---------|
| Syne | Display | SIL Open Font License 1.1 |
| DM Sans | Body | SIL Open Font License 1.1 |
| JetBrains Mono | Mono | SIL Open Font License 1.1 |

## Demo audio

| Asset | Path | Notes |
|-------|------|-------|
| demo-beat-90bpm.wav | `public/demo-beat-90bpm.wav` | Ship only if you hold redistribution rights; replace before commercial launch if unclear |

## LGPL-3.0 — lamejs

`lamejs` is used **only in the browser** to encode MP3 exports (`src/lib/audio/export-audio.ts`).

Commercial obligations typically include:

1. Providing copyright / license notice for lamejs (this file + `/licenses` page).
2. Not relicensing lamejs under a proprietary license.
3. If you modify lamejs source, those modifications remain LGPL-3.0 and you must offer corresponding source.
4. Users must be able to replace the LGPL library (web dynamic `import()` helps).

**WAV export does not use lamejs.** Prefer documenting MP3 as an optional encoder path.

This is not legal advice — have counsel review LGPL distribution for your shipping model.

## Icons / UI

Lucide icons: ISC. shadcn/ui patterns: MIT.

## Action items before charging money

- [ ] Re-run this audit on the locked `package-lock.json`
- [ ] Confirm demo beat ownership or remove it
- [ ] Counsel review of LGPL MP3 path
- [ ] Keep license texts available at `/licenses`
