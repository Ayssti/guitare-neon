<div align="center">

# 🎸 GuitareNeon

### Interactive Guitar & Piano Music Theory, MP3 Chord Analyzer & Improvisation Workstation

Explore scales, chords, triads & Roman numeral degrees, switch seamlessly between **Guitar** and **Piano**, analyze **MP3 tracks** into editable chord charts, transpose with a **Virtual Capo**, and practice improvisation over **real-time Guide Tones** — all 100% offline in a crisp **Dark Solarized** interface.

<p>
  <a href="https://ayssti.github.io/guitare-neon/"><img src="https://img.shields.io/badge/Live_App-GitHub_Pages-2aa198?style=flat-square&logo=githubpages&logoColor=white" alt="Live App on GitHub Pages" /></a>
  <a href="https://github.com/Ayssti/guitare-neon/releases"><img src="https://img.shields.io/github/v/release/Ayssti/guitare-neon?style=flat-square&color=268bd2&label=Desktop_Download" alt="Latest Release" /></a>
  <img src="https://img.shields.io/badge/Angular-22_Zoneless-dd0031?style=flat-square&logo=angular&logoColor=white" alt="Angular 22" />
  <img src="https://img.shields.io/badge/Tauri-2-ffc131?style=flat-square&logo=tauri&logoColor=111" alt="Tauri 2" />
  <img src="https://img.shields.io/badge/TypeScript-6.0-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 6" />
  <img src="https://img.shields.io/badge/UI-EN_%7C_FR-6c71c4?style=flat-square" alt="Bilingual EN / FR" />
</p>

<p>
  <a href="https://ayssti.github.io/guitare-neon/">🌐 Try Online</a> •
  <a href="#-features">Features</a> •
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-scripts">Scripts</a> •
  <a href="#-tech-stack--architecture">Architecture</a> •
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

### Option 1 — Use Directly in the Browser
Open the hosted web app on [**GitHub Pages**](https://ayssti.github.io/guitare-neon/) — everything runs locally in your browser (Web Audio + IndexedDB).

### Option 2 — Lightweight Desktop App (Tauri 2)
Download the latest prebuilt Windows (`.exe` / `.msi`), macOS (`.dmg`), or Linux (`.AppImage` / `.deb`) binary from the [**Releases**](https://github.com/Ayssti/guitare-neon/releases) page.

### Option 3 — Run from Source
**Prerequisites**:
- [Node.js](https://nodejs.org/) 22+ and npm 10+
- For desktop builds (`tauri:dev` / `tauri:build`): [Rust toolchain](https://rustup.rs/) + platform [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/)

```bash
git clone https://github.com/Ayssti/guitare-neon.git
cd guitare-neon
npm install

# Run in the browser (http://localhost:4200)
npm start

# Or launch as a lightweight Tauri 2 desktop app
npm run tauri:dev
```

---

## 📦 Scripts

| Command | Description |
| --- | --- |
| `npm start` | Start Angular dev server (`http://localhost:4200`) + local YouTube→MP3 API |
| `npm run setup:youtube` | Download standalone `yt-dlp` & `ffmpeg` binaries into `src-tauri/binaries/` |
| `npm run build` | Build the production web bundle into `dist/guitare-neon` |
| `npm run build:gh-pages` | Build the production bundle configured for GitHub Pages (`/guitare-neon/`) |
| `npm run lint` | Run ESLint across `src/**/*.{ts,html}` |
| `npm run tauri:dev` | Run Angular dev server inside the Tauri 2 desktop window |
| `npm run tauri:build` | Build optimized native desktop installers into `src-tauri/target/release/bundle/` |
| `npm run tauri:build:bundled` | Build desktop installers with bundled `yt-dlp` & `ffmpeg` sidecars (run `setup:youtube` first) |

---

## 🛠️ Tech Stack & Architecture

- **Frontend**: Angular 22 (Zoneless change detection, Signals, Standalone components, native `@if` / `@for` control flow) & TypeScript 6
- **Desktop**: Tauri 2 (Rust + native OS WebView — tiny binary & low memory footprint)
- **Audio & AI Analysis**: Web Audio API, in-browser ONNX Runtime Web (WASM) running **CREMA** (ISMIR 2017, BSD-2-Clause, 170-chord recognition) & **LinkSeg** (ISMIR 2024, CC-BY 4.0, song structure analysis) with pure-DSP fallback, real-time pitch shifter, IndexedDB & `localStorage` (see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md))
- **CI/CD & Quality**: GitHub Actions (GitHub Pages), ESLint 10 + `typescript-eslint` + `angular-eslint`

<details>
<summary><b>📂 View Project Structure</b></summary>

```text
├── .github/workflows/
│   └── deploy-pages.yml                # Automatic GitHub Pages deployment
├── docs/
│   └── demo.gif                        # Animated README walkthrough
├── src-tauri/
│   ├── src/
│   │   ├── main.rs                     # Tauri desktop entry point
│   │   └── lib.rs                      # Tauri application builder
│   ├── capabilities/default.json       # Tauri v2 window permissions
│   ├── icons/                          # Cross-platform app icons (.ico, .icns, PNG)
│   ├── Cargo.toml                      # Rust dependencies & size-optimized release profile
│   └── tauri.conf.json                 # Tauri v2 window & bundle configuration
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
