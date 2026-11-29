<div align="center">

# 🎸 GuitareNeon

### Interactive Guitar & Piano Music Theory, MP3 Chord Analyzer & Improvisation Workstation

Explore scales, chords, triads & Roman numeral degrees, switch seamlessly between **Guitar** and **Piano**, analyze **MP3 tracks** into editable chord charts, transpose with a **Virtual Capo**, and practice improvisation over **real-time Guide Tones** — all 100% offline in a crisp **Dark Solarized** interface.

<p>
  <a href="https://github.com/Ayssti/guitare-neon/releases"><img src="https://img.shields.io/github/v/release/Ayssti/guitare-neon?style=flat-square&color=2aa198&label=Download" alt="Latest Release" /></a>
  <img src="https://img.shields.io/badge/Angular-22_Zoneless-dd0031?style=flat-square&logo=angular&logoColor=white" alt="Angular 22" />
  <img src="https://img.shields.io/badge/Electron-35-47848f?style=flat-square&logo=electron&logoColor=white" alt="Electron 35" />
  <img src="https://img.shields.io/badge/TypeScript-6.0-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 6" />
  <img src="https://img.shields.io/badge/Audio-Web_Audio_DSP-b58900?style=flat-square" alt="Web Audio DSP" />
  <img src="https://img.shields.io/badge/UI-EN_%7C_FR-268bd2?style=flat-square" alt="Bilingual EN / FR" />
</p>

<p>
  <a href="#-features">Features</a> •
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-scripts">Scripts</a> •
  <a href="#-architecture">Architecture</a> •
  <a href="https://github.com/Ayssti/guitare-neon/releases">Releases</a>
</p>

<br />

<img src="docs/demo.gif" alt="GuitareNeon interactive demo — Guitar Explorer, Circle of Fifths, Piano Mode, Improvisation with Guide Tones, and Song Player with Virtual Capo" width="100%" />

<sub><i>Live tour: Guitar Explorer &amp; Triads → Interactive Circle of Fifths → Piano Mode → Improv &amp; Guide Tones → Song Player &amp; Virtual Capo</i></sub>

</div>

---

## ✨ Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🎸 Guitar &amp; 🎹 Piano Dual Mode</h3>
      <ul>
        <li><b>Interactive Fretboard &amp; Multi-Octave Piano</b>: Switch instruments in one click with synchronized harmonic color coding (Root, 3rd, 5th, 7th, Extensions, Scale).</li>
        <li><b>Complete Voicing Library</b>: Open-string chords, CAGED shapes, Drop 2, Jazz shells, and theory-verified <b>close-voiced triads</b> across all adjacent string sets &amp; inversions.</li>
        <li><b>Built-in Web Audio Synth</b>: Guitar pluck, piano, backing bassline, and metronome — zero external soundfonts required.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🎼 Harmony Explorer &amp; Circle of Fifths</h3>
      <ul>
        <li><b>Scales, Modes &amp; Diatonic Chords</b>: Major, minor, modal, pentatonic, blues, and exotic scales with diatonic triads &amp; 7th chords.</li>
        <li><b>Roman Numeral Degrees</b>: Prominent harmonic function badges (<code>Imaj7</code>, <code>ii7</code>, <code>V7</code>, <code>iiø7</code>) across Explorer, Song Player, and Improvisation.</li>
        <li><b>Interactive Circle of Fifths</b>: Explore neighboring keys, relative minors, secondary dominants, and modal interchange in one click.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🎵 Song Player &amp; MP3 Audio Analyzer</h3>
      <ul>
        <li><b>Client-Side MP3 DSP Analysis</b>: Drop any MP3 (stored locally in IndexedDB) to detect <b>BPM</b>, <b>key</b>, <b>chord grid</b>, and <b>song structure</b>.</li>
        <li><b>Full Editing &amp; Looping</b>: Override the detected key (with fixed-key re-analysis), edit sections visually or via quick text syntax, and loop any section infinitely.</li>
        <li><b>1-Click Transpose &amp; Virtual Capo</b>: Shift full charts by <code>±12</code> semitones (with real-time MP3 pitch-shifting) or enable a guitar Virtual Capo for simplified shapes.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>✨ Improvisation &amp; Reverse Chord Finder</h3>
      <ul>
        <li><b>Progression Generator</b>: Playable backing loops in <b>Jazz II–V–I</b>, <b>Blues</b>, <b>Pop</b>, <b>Neo-Soul</b>, and <b>Bossa Nova</b> with a synthesized backing bassline.</li>
        <li><b>Real-Time Guide Tones</b>: Glowing target notes (3rds &amp; 7ths) update live on the neck or keyboard at every chord change.</li>
        <li><b>Reverse Chord Detector</b>: Click notes directly on the fretboard or piano to identify chords, inversions, slash chords (<code>C/E</code>, <code>D/F♯</code>), and matching scales.</li>
      </ul>
    </td>
  </tr>
</table>

> **🌐 Bilingual & Musician-Friendly**: Instant **English / French** UI toggle in the header, **C D E** / **Do Ré Mi** note notation with clean Unicode accidentals (`♯` / `♭`), **Intervals** view (`R`, `3`, `5`, `♭7`), and a searchable **Song Library** with JSON import/export.

---

## 🚀 Quick Start

### Option 1 — Desktop App (No Setup)
Download the latest prebuilt Windows (`.exe` installer or portable) or Linux (`.AppImage`) binary from the [**Releases**](https://github.com/Ayssti/guitare-neon/releases) page.

### Option 2 — Run from Source
**Prerequisites**: [Node.js](https://nodejs.org/) 22+ and npm 10+

```bash
git clone https://github.com/Ayssti/guitare-neon.git
cd guitare-neon
npm install

# Run in the browser (http://localhost:4200)
npm start

# Or launch as an Electron desktop app
npm run electron:dev
```

---

## 📦 Scripts

| Command | Description |
| --- | --- |
| `npm start` | Start the Angular dev server at `http://localhost:4200` |
| `npm run build` | Build the production web bundle into `dist/guitare-neon` |
| `npm run lint` | Run ESLint across `src/**/*.{ts,html}` |
| `npm run electron:dev` | Run Angular dev server and Electron desktop app concurrently |
| `npm run electron:start` | Build the production bundle and launch Electron |
| `npm run electron:build` | Build a Windows portable executable (`.exe`) into `release/` |
| `npm run electron:build:nsis` | Build a Windows NSIS installer (`Setup.exe`) into `release/` |
| `npm run electron:build:linux` | Build a Linux `AppImage` into `release/` |

---

## 🛠️ Tech Stack & Architecture

- **Frontend**: Angular 22 (Zoneless change detection, Signals, Standalone components, native `@if` / `@for` control flow) & TypeScript 6
- **Desktop**: Electron 35 + `electron-builder`
- **Audio & Storage**: Web Audio API, custom FFT/chroma/Viterbi MP3 analyzer, real-time pitch shifter, IndexedDB & `localStorage`
- **Code Quality**: ESLint 10 + `typescript-eslint` + `angular-eslint`

<details>
<summary><b>📂 View Project Structure</b></summary>

```text
├── docs/
│   └── demo.gif                        # Animated README walkthrough
├── electron/
│   ├── main.js                         # Electron main process
│   └── installer.nsi                   # Single-pass NSIS Windows installer script
├── src/app/
│   ├── components/
│   │   ├── header/                     # Navigation, instrument, tuning & FR/EN switches
│   │   ├── theory-controls/            # Key, scale, active chord & diatonic Roman degrees
│   │   ├── fretboard/                  # Interactive SVG guitar fretboard
│   │   ├── chord-diagram/              # Guitar chord voicings, triads & diagram viewer
│   │   ├── piano-keyboard/             # Interactive multi-octave piano keyboard
│   │   ├── piano-chord-panel/          # Piano chord inversions & voicings
│   │   ├── reverse-chord-bar/          # Reverse chord, slash-chord & scale detector
│   │   ├── circle-of-fifths/           # Interactive Circle of Fifths
│   │   ├── improv-progression/         # Progression generator, bassline & guide tones
│   │   ├── song-player/                # Song chart, MP3 player, transpose & virtual capo
│   │   └── song-library/               # Searchable song manager modal & JSON I/O
│   ├── models/
│   │   └── music.models.ts             # Music theory, voicing & song data models
│   └── services/
│       ├── music-theory.service.ts     # Scales, chords, voicings & Roman numeral engine
│       ├── audio-engine.service.ts     # Web Audio guitar, piano, bass & metronome synth
│       ├── audio-analysis.service.ts   # Client-side MP3 BPM/key/chord/structure DSP
│       ├── audio-pitch-shifter.ts      # Real-time Web Audio MP3 pitch shifter
│       ├── audio-storage.service.ts    # IndexedDB storage for imported MP3 tracks
│       ├── song-storage.service.ts     # Song persistence & JSON import/export
│       └── i18n.service.ts             # English / French localization
├── eslint.config.mjs                   # ESLint flat config for Angular 22 + TS
└── package.json
```

</details>
