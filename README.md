# GuitareNeon

An interactive **guitar & piano music theory, chord explorer, MP3 chord analyzer, and improvisation workstation** with a clean **Dark Solarized** interface. Built with **Angular 22 (Zoneless + Signals)** and packaged for desktop with **Electron**.

---

## Features

### Dual Instrument Mode (Guitar & Piano)
- **Interactive Guitar Fretboard**: Full neck visualization with configurable tunings, fret-range filters, scale overlays, and voicing-only isolation.
- **Interactive Piano Keyboard**: Multi-octave playable keyboard synchronized with chords, scales, and voicings.
- **Comprehensive Chord Voicings**: Automatically generated and theory-verified voicings including **open-string chords**, **CAGED shapes**, **Drop 2**, **Jazz shells**, and complete **close-voiced triads** across all adjacent string sets and inversions.
- **Built-in Web Audio Synth**: Realistic guitar pluck, piano, metronome, and bass accompaniment synthesis with zero external soundfont dependencies.

### Music Theory & Harmony Explorer
- **Scales, Modes & Diatonic Chords**: Explore major, minor, modal, pentatonic, blues, and exotic scales alongside their diatonic triads and 7th chords.
- **Roman Numeral Degrees**: Clear harmonic function badges (`Imaj7`, `ii7`, `V7`, `♭VII`, etc.) displayed across the Explorer, Song Player, and Improvisation panels.
- **Interactive Circle of Fifths**: Inspect neighboring keys, relative minors, secondary dominants, and modal interchange chords at a glance.
- **Reverse Chord Detector (*"What chord is this?"*)**: Click notes directly on the fretboard or piano keyboard to identify exact chords — including inversions and slash chords (`C/E`, `D/F♯`) — and find compatible scales.

### Song Player & MP3 Audio Analyzer
- **Automatic MP3 Analysis**: Import any MP3 track (stored locally via IndexedDB) to detect **BPM**, **musical key**, **chord grid**, and **song structure** using client-side Web Audio DSP (high-resolution FFT, separate bass & harmonic chroma extraction, and Viterbi smoothing).
- **Editable Key & Structure**: Override the detected key (with optional fixed-key re-analysis), edit sections visually, use the quick text chart editor, or loop any section infinitely.
- **Live Tempo & Speed Control**: Adjust BPM or playback speed (`0.75×`, `0.85×`, `1×`) in real time with pitch preservation.
- **1-Click Transposition & Virtual Capo**: Transpose any song chart by ±12 semitones — including real-time Web Audio pitch-shifting for MP3 tracks — or enable a **Virtual Capo** on guitar to display easy chord shapes while keeping the original sounding key.
- **Song Library**: Organize songs with search, favorites, categories, reordering, duplication, deletion, and JSON import/export.

### Improvisation & Progression Generator
- **Style Presets**: Generate playable backing progressions across styles (**Jazz II–V–I**, **Blues**, **Pop**, **Neo-Soul**, **Bossa**, and more).
- **Real-Time Guide Tones**: Automatically highlight chord target notes (3rds and 7ths) on the fretboard or piano on every chord change.
- **Backing Bassline**: Toggleable synthesized bassline tailored to the selected style for practicing improvisation.

### Bilingual UI & Notation
- Instant **English / French** interface switch in the header.
- Toggle between **English** (`C`, `D`, `E`) and **French solfège** (`Do`, `Ré`, `Mi`) note labels with clean Unicode accidentals (`♯` / `♭`), or switch to **Interval** mode (`R`, `3`, `5`, `♭7`).

---

## Tech Stack

- **Framework**: Angular 22 (Zoneless change detection, Signals, Standalone components, native `@if`/`@for` control flow)
- **Language**: TypeScript 6
- **Desktop**: Electron 35 + `electron-builder`
- **Audio & Storage**: Web Audio API, custom DSP chord/BPM analyzer, real-time pitch shifter, IndexedDB + `localStorage`
- **Linting**: ESLint 10 + `typescript-eslint` + `angular-eslint`

---

## Getting Started

### Prerequisites
- **Node.js** 22+ (LTS or current)
- **npm** 10+

### Installation
```bash
git clone <repository-url>
cd guitare-neon-angular-electron-v2
npm install
```

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm start` | Start the Angular dev server at `http://localhost:4200` |
| `npm run build` | Build the production web bundle into `dist/guitare-neon` |
| `npm run lint` | Run ESLint across `src/**/*.{ts,html}` |
| `npm run electron:dev` | Run the Angular dev server and Electron desktop app concurrently |
| `npm run electron:start` | Build the production bundle and launch the Electron desktop app |
| `npm run electron:build` | Build a Windows portable executable (`.exe`) into `release/` |
| `npm run electron:build:nsis` | Build a Windows NSIS installer into `release/` |
| `npm run electron:build:linux` | Build a Linux `AppImage` into `release/` |

---

## Project Structure

```text
├── electron/                     # Electron main & preload scripts
├── src/
│   └── app/
│       ├── components/
│       │   ├── header/                 # Navigation, instrument & language switches
│       │   ├── theory-controls/        # Key, scale, chord & diatonic controls
│       │   ├── fretboard/              # Interactive SVG guitar fretboard
│       │   ├── chord-diagram/          # Guitar chord voicings & diagram viewer
│       │   ├── piano-keyboard/         # Interactive multi-octave piano
│       │   ├── piano-chord-panel/      # Piano chord inversions & voicings
│       │   ├── reverse-chord-bar/      # Reverse chord & scale detector
│       │   ├── circle-of-fifths/       # Interactive Circle of Fifths
│       │   ├── improv-progression/     # Progression generator & guide tones
│       │   ├── song-player/            # Song chart, MP3 player, transpose & capo
│       │   └── song-library/           # Searchable song manager modal
│       ├── models/
│       │   └── music.models.ts         # Music theory, voicing & song interfaces
│       └── services/
│           ├── music-theory.service.ts # Scales, chords, voicings & Roman degrees
│           ├── audio-engine.service.ts # Web Audio guitar, piano, bass & click synth
│           ├── audio-analysis.service.ts # Client-side MP3 BPM/key/chord/structure DSP
│           ├── audio-pitch-shifter.ts  # Real-time Web Audio MP3 pitch shifter
│           ├── audio-storage.service.ts  # IndexedDB storage for MP3 tracks
│           ├── song-storage.service.ts # Song persistence & JSON import/export
│           └── i18n.service.ts         # FR / EN translations
├── eslint.config.mjs             # ESLint flat config for Angular 22 + TS
└── package.json
```
