<div align="center">

# 🎸 GuitareNeon

### Free Offline AI Song Analyzer & Interactive Guitar, Bass & Piano Music Theory Workstation

Drop any **MP3** or paste a **YouTube URL** to automatically extract **BPM, key, chords (Top-3 AI candidates), and song structure** — then play along with a live-synced **Guitar (6/7-string)**, **Bass (4/5-string)**, or **4-Octave Piano**, **Virtual Capo**, **real-time pitch-shifting**, **Gallery Chord Diagrams**, and an **Interactive Circle of Fifths**. 100% free, no account, 100% local & offline.

<p>
  <a href="https://ayssti.github.io/guitare-neon/"><img src="https://img.shields.io/badge/Live_App-GitHub_Pages-2aa198?style=flat-square&logo=githubpages&logoColor=white" alt="Live App on GitHub Pages" /></a>
  <a href="https://github.com/Ayssti/guitare-neon/releases"><img src="https://img.shields.io/github/v/release/Ayssti/guitare-neon?style=flat-square&color=268bd2&label=Desktop_Download" alt="Latest Release" /></a>
  <img src="https://img.shields.io/badge/AI-ONNX_WASM_(CREMA_+_LinkSeg)-d33682?style=flat-square" alt="In-Browser ONNX AI" />
  <img src="https://img.shields.io/badge/Angular-22_+_NgRx_Signals-dd0031?style=flat-square&logo=angular&logoColor=white" alt="Angular 22 & NgRx Signals" />
  <img src="https://img.shields.io/badge/Tauri-2-ffc131?style=flat-square&logo=tauri&logoColor=111" alt="Tauri 2" />
  <img src="https://img.shields.io/badge/UI-EN_%7C_FR-6c71c4?style=flat-square" alt="Bilingual EN / FR" />
</p>

<p>
  <a href="https://ayssti.github.io/guitare-neon/">🌐 Try Online</a> •
  <a href="#-ai-song-analyzer--mp3--youtube-to-chord-chart">AI Song Analyzer</a> •
  <a href="#-all-features">Features</a> •
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-tech-stack--architecture">Architecture</a> •
  <a href="https://github.com/Ayssti/guitare-neon/releases">Releases</a>
</p>

<br />

<img src="docs/demo.gif" alt="GuitareNeon v1.1 demo — AI MP3 & YouTube Song Analyzer, Compatible Scales & Virtual Capo, Full-Width Chord Gallery, Circle of Fifths, 4-Octave Piano Mode, Improv Mixer & 5-String Bass" width="100%" />

<sub><i>Live tour: MP3 / YouTube AI Song Import → Structured Chart &amp; Synced Fretboard → Compatible Scales &amp; Virtual Capo → Full-Width Chord Gallery → Circle of Fifths → 4-Octave Piano Mode → Improv Mixer &amp; Guide Tones → 5-String Bass &amp; Rosewood Theme</i></sub>

</div>

---

## 🎧 AI Song Analyzer — MP3 & YouTube to Chord Chart

Turn any song into a fully interactive practice chart — **privately and 100% locally** (no server upload, no subscription, no audio leaves your machine):

| Step | What GuitareNeon does automatically |
| --- | --- |
| **1. Drop MP3 or YouTube URL** | Drag & drop any local MP3 (persisted in **IndexedDB**) or paste a **YouTube** link (desktop / local dev sidecar via `yt-dlp` + `ffmpeg`). |
| **2. Local Neural Audio Analysis** | Runs **CREMA** (170-chord neural recognition, ISMIR 2017) & **LinkSeg** (song segmentation, ISMIR 2024) directly in WebAssembly via **ONNX Runtime Web**, paired with dynamic beat tracking and a pure-DSP fallback. |
| **3. Structured, Editable Chart** | Generates a clean bar-by-bar grid grouped into **Intro / Verse / Chorus / Bridge** with **Roman numeral degrees** (`i7`, `iv7`, `♭VII7`, `V7`), **Top-3 AI chord candidates** with confidence scores in the bar editor, key override with fixed-key re-analysis, and quick-text editing. |
| **4. Live-Synced Practice Tools** | Play the original MP3 while the **Guitar / Bass fretboard**, **4-octave Piano**, and **Chord Voicings** (with **Voice Leading**) follow every bar in real time. Loop any section, discover **Compatible Scales (`%` match)** per section or full song, slow down playback, transpose **`±12` semitones** with **real-time MP3 pitch-shifting**, or activate a **Virtual Capo**. |

---

## ✨ All Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🎸 Guitar (6/7c), Bass (4/5c) &amp; 🎹 4-Octave Piano</h3>
      <ul>
        <li><b>3 Dedicated Instruments</b>: Switch between <b>Guitar (6 &amp; 7-string)</b>, <b>Bass (4 &amp; 5-string)</b>, and a <b>4-octave Piano (C2–C6)</b> with instrument-specific tunings, left-handed mode, and synthesized Web Audio playback.</li>
        <li><b>Compact ↔ Full-Width Gallery Diagrams</b>: Compare and audition every voicing at once with direct <b>inversion selectors</b> (<code>Root</code>, <code>1st</code>, <code>2nd</code>, <code>3rd</code>), fret-zone filters, and comfort badges (<code>Easy</code>, <code>Barre</code>, <code>Jazz</code>).</li>
        <li><b>Complete Voicing Engine</b>: Open chords, CAGED shapes, strict <code>1–3–7</code> <b>Jazz Shells</b>, close-voiced <b>Triads</b>, <b>Slash chords</b> (<code>D/F♯</code>, <code>F/G</code>), root-position <b>Drop 2</b>, and <b>Bill Evans Rootless Type A/B</b> piano voicings with <code>LH / RH</code> breakdown.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🎼 Harmony Explorer &amp; Interactive Circle of Fifths</h3>
      <ul>
        <li><b>Scales, Modes &amp; Insights</b>: 12 scales/modes with clickable scale notes, characteristic note highlight, parent/relative shortcuts, and collapsible usage/examples/formula drawer.</li>
        <li><b>23 Chord Qualities &amp; Harmonic Ideas</b>: From triads to <code>maj9</code>, <code>m9</code>, <code>7♯9</code>, <code>7♭9</code>, <code>13</code>, and slash basses — with live <b>Enrich · Substitute · Next</b> chord suggestions and Chord-Scale <b>Intervals</b> mode.</li>
        <li><b>Upgraded Circle of Fifths</b>: 6-chord golden diatonic window with Roman degrees, <b>180° Tritone</b> marker, <b>Learn &amp; Uses</b> playable audio demos, and a <b>12-Key Practice Tour</b> featuring the <i>Tune Up</i> Jazz <code>Imaj7 → im7</code> 2-5-1 chain.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>✨ Improvisation Studio &amp; Guide Tones</h3>
      <ul>
        <li><b>Playable Backing Loops</b>: 8 styles (<b>Jazz II–V–I</b>, <b>Blues</b>, <b>Bossa Nova</b>, <b>Neo-Soul</b>, <b>Funk</b>, <b>Pop</b>, <b>Rock/Folk</b>, <b>Lo-Fi</b>) with individual track volume sliders (<b>Drums, Bass, Chords, Click</b>).</li>
        <li><b>Real-Time Guide Tones &amp; Next-Chord Preview</b>: Glowing 3rds &amp; 7ths + target chord preview rings update ahead of every bar change, with 1-click export to the Song Player.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🔎 Reverse Chord Finder &amp; Ergonomics</h3>
      <ul>
        <li><b>Reverse Chord &amp; Scale Detector</b>: Click notes on any fretboard or piano key to detect exact chords, inversions, slash chords, and compatible scales.</li>
        <li><b>Two Themes &amp; Instant State Sync</b>: Toggle between <b>Dark Solarized</b> and <b>Warm Dark Rosewood</b>; all settings, active chord/scale, and active song chart persist automatically across reloads.</li>
      </ul>
    </td>
  </tr>
</table>

> **🌐 Bilingual & Musician-Friendly**: Instant **English / French** UI toggle, **C D E** / **Do Ré Mi** notation with clean Unicode accidentals (`♯` / `♭`), **Notes / Intervals** chord-scale toggle, large-screen responsive scaling, PWA offline support, and JSON library import/export.

---

## 🚀 Quick Start

### Option 1 — Use Directly in the Browser (No Install)
Open [**https://ayssti.github.io/guitare-neon/**](https://ayssti.github.io/guitare-neon/) — runs 100% locally in your browser (Web Audio + ONNX WASM + IndexedDB).

### Option 2 — Lightweight Desktop App (Tauri 2)
Download the latest prebuilt Windows (`.exe` / `.msi`), macOS (`.dmg`), or Linux (`.AppImage` / `.deb`) binary from [**Releases**](https://github.com/Ayssti/guitare-neon/releases) (includes native YouTube→MP3 sidecar support in bundled builds).

### Option 3 — Run from Source
**Prerequisites**:
- [Node.js](https://nodejs.org/) 22+ and npm 10+
- For desktop builds (`tauri:dev` / `tauri:build`): [Rust toolchain](https://rustup.rs/) + [Tauri v2 prerequisites](https://v2.tauri.app/start/prerequisites/)

```bash
git clone https://github.com/Ayssti/guitare-neon.git
cd guitare-neon
npm install

# Run in the browser (http://localhost:4200 + local YouTube→MP3 API)
npm start

# Or launch as a lightweight Tauri 2 desktop app
npm run tauri:dev
```

---

## 📦 Scripts

| Command | Description |
| --- | --- |
| `npm start` | Start Angular dev server (`http://localhost:4200`, auto `--poll 500` on WSL `/mnt/*`) + local YouTube→MP3 API |
| `npm run setup:youtube` | Download standalone `yt-dlp` & `ffmpeg` binaries into `src-tauri/binaries/` |
| `npm run build` | Build the production web bundle into `dist/guitare-neon` |
| `npm run build:gh-pages` | Build the production bundle configured for GitHub Pages (`/guitare-neon/`) |
| `npm run lint` | Run ESLint across `src/**/*.{ts,html}` |
| `npm run tauri:dev` | Run Angular dev server inside the Tauri 2 desktop window |
| `npm run tauri:build` | Build optimized native desktop installers into `src-tauri/target/release/bundle/` |
| `npm run tauri:build:bundled` | Build desktop installers with bundled `yt-dlp` & `ffmpeg` sidecars (run `setup:youtube` first) |

---

## 🛠️ Tech Stack & Architecture

- **Frontend & State**: Angular 22 (Zoneless, Signals, `@defer` lazy panels, Standalone components), **`@ngrx/signals` 22** (`AppStore` + `SongPlayerStore` + custom `withStorageSync` feature) & TypeScript 6
- **Desktop**: Tauri 2 (Rust + native OS WebView — tiny binary & low memory footprint)
- **Audio & AI Analysis**: Web Audio API, in-browser **ONNX Runtime Web (WASM)** running **CREMA** (ISMIR 2017, BSD-2-Clause) & **LinkSeg** (ISMIR 2024, CC-BY 4.0) with pure-DSP fallback, real-time pitch shifter, IndexedDB & `localStorage` (see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md))
- **CI/CD & Quality**: GitHub Actions (GitHub Pages), ESLint 10 + `typescript-eslint` + `angular-eslint`

<details>
<summary><b>📂 View Project Structure</b></summary>

```text
├── .github/workflows/
│   └── deploy-pages.yml                # Automatic GitHub Pages deployment
├── docs/
│   └── demo.gif                        # Animated v1.1 walkthrough
├── public/
│   ├── models/                         # CREMA & LinkSeg ONNX neural models
│   ├── og-preview.jpg                  # Social sharing preview card
│   ├── robots.txt & sitemap.xml        # Search engine indexing metadata
│   └── manifest.webmanifest & sw.js    # Offline-capable PWA setup
├── src-tauri/
│   ├── src/                            # Tauri 2 Rust entry point & YouTube sidecar bridge
│   ├── capabilities/default.json       # Tauri v2 window permissions
│   ├── Cargo.toml & tauri.conf.json    # Desktop release config
├── src/app/
│   ├── store/
│   │   ├── app.store.ts                # Global NgRx SignalStore (instrument, theory, UI)
│   │   ├── song-player.store.ts        # Dedicated Song Player & ActiveSongState SignalStore
│   │   └── features/
│   │       └── with-storage-sync.feature.ts  # Reusable localStorage sync SignalStore feature
│   ├── components/
│   │   ├── header/                     # Navigation, Guitar/Bass/Piano, tuning & FR/EN switches
│   │   ├── theory-controls/            # Key, scale insights, active chord, ideas & Roman degrees
│   │   ├── fretboard/                  # Interactive 4/5/6/7-string guitar & bass fretboard
│   │   ├── chord-diagram/              # Compact & full-width Gallery voicings, shells & triads
│   │   ├── piano-keyboard/             # Interactive 4-octave (C2–C6) piano keyboard
│   │   ├── piano-chord-panel/          # Piano inversions, Drop 2, Shell & Rootless Type A/B
│   │   ├── reverse-chord-bar/          # Reverse chord, slash-chord & scale detector
│   │   ├── circle-of-fifths/           # Harmony wheel, Learn & Uses demos & 12-Key 2-5-1 tour
│   │   ├── improv-progression/         # Progression generator, track mixer & guide tones
│   │   ├── song-player/                # AI MP3/YouTube analyzer, chart, transpose & virtual capo
│   │   └── song-library/               # Searchable song manager modal & JSON I/O
│   ├── models/
│   │   └── music.models.ts             # Music theory, voicing & song data models
│   └── services/
│       ├── music-theory.service.ts     # Scales, chords, voicings, shells & Roman numeral engine
│       ├── audio-engine.service.ts     # Web Audio guitar, bass, piano, drums & metronome synth
│       ├── neural-audio-analysis.service.ts  # In-browser ONNX CREMA & LinkSeg inference
│       ├── audio-analysis.service.ts   # Client-side MP3 BPM/key/chord/structure DSP + AI pipeline
│       ├── audio-pitch-shifter.ts      # Real-time Web Audio MP3 pitch shifter
│       ├── audio-storage.service.ts    # IndexedDB storage for imported MP3 tracks
│       ├── song-storage.service.ts     # Song persistence & JSON import/export
│       └── i18n.service.ts             # English / French localization
├── eslint.config.mjs                   # ESLint flat config for Angular 22 + TS
└── package.json
```

</details>
