<div align="center">

# 🎵 Cadence

### Chord Recognition, Key Detection & Real-Time Playback Studio

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-blue?style=flat-square&logo=react)](https://react.dev/)
[![Tone.js](https://img.shields.io/badge/Tone.js-Audio%20Engine-orange?style=flat-square)](https://tonejs.github.io/)
[![Essentia.js](https://img.shields.io/badge/Essentia.js-DSP%20Wasm-purple?style=flat-square)](https://mtg.github.io/essentia.js/)
[![License: MIT](https://img.shields.io/badge/License-MIT-emerald?style=flat-square)](LICENSE)

<p align="center">
  <b>Cadence</b> is a client-side digital signal processing (DSP) workstation for musicians, producers, and educators. Upload any audio file to instantly extract harmonic progressions, estimate musical key and tempo, and practice with real-time synchronized guitar voicings, interactive transposition, and looping.
</p>

</div>

---

## ✨ Features

- **⚡ Client-Side Audio Pipeline**: 100% private, zero-backend processing. Audio decoding, resampling, and DSP feature extraction run entirely in the browser using WebAssembly and Web Workers.
- **🎼 Harmonic Analysis Pipeline**:
  - Harmonic Pitch Class Profiles (HPCP) combine direct and whitened spectral peaks. Chord scoring considers inversions, the musical key and recurring chords.
  - Viterbi path decoding / Hidden Markov Model (HMM) smoothing for musically coherent chord transitions.
  - Key estimation with Essentia’s bgate profile and a strength estimate.
  - Beat tracking, dynamic BPM calculation, and time signature estimation.
- **🎸 Smart Fretboard Voicings & Capo Engine**:
  - Interactive SVG guitar chord diagrams with fingerings, open strings, and barre markers.
  - **3 Voicing Modes**:
    - `Easy`: Simplifies to open chords with an **automatic optimal capo calculator**.
    - `Intermediate`: Clean triad structures.
    - `Hard`: Extended voicings (7ths, 9ths, sus2/sus4, dim, aug).
- **⏱️ Hardware-Accelerated 60fps Timeline**:
  - Sub-frame playhead synchronization with beat indicators and upcoming chord lookahead countdowns.
  - Interactive clickable chord blocks for instant scrubbing.
- **📄 Dual View Modes**:
  - **Progression Timeline**: Continuous scrolling horizontal chord track with live guitar chart hero.
  - **Chord Sheet View**: Traditional measure-aligned chord charts with beat rhythm markers.
- **🎛️ Practice Studio Controls**:
  - **Live Semitone Transposition**: Real-time pitch shifting powered by Tone.js without altering playback speed.
  - **Tempo Scaling**: Slow down (0.25x) or speed up (2.0x) with native pitch preservation.
  - **A/B Section Looping**: Loop verses, choruses, or custom ranges for focused instrument rehearsal.
- **🌊 Interactive Waveform & Visualizer**:
  - High-resolution amplitude waveform with colored song section boundaries and seeking.
  - Rhythmic metronome visualizer synchronized to detected beat grids.

---

## 🏗️ Architecture & Audio Pipeline

```mermaid
graph TD
    A[Audio File: MP3 / WAV / FLAC / OGG] --> B[Tone.js AudioBuffer]
    B --> C[OfflineAudioContext Resampler: 44.1 kHz Mono]
    C --> D[Web Worker: audioWorker.js]
    
    subgraph Web Worker Pipeline
        D --> E[Essentia.js WASM Engine]
        E --> F[HPCP Chromagram & Spectral Peaks]
        E --> G[BeatTrackerMultiFeature & Tempo]
        E --> H[Key & Mode Detection]
        F --> I[Chord Template Correlation Matrix]
        I --> J[Viterbi / HMM Temporal Smoothing]
    end

    J --> K[Main Thread React State]
    G --> K
    H --> K

    subgraph Audio Playback Graph
        L[HTMLAudioElement] --> M[Tone.MediaElementSource]
        M --> N[Tone.PitchShift Transposer]
        N --> O[Tone.Destination Audio Context]
    end

    K --> P[Synchronized 60fps RequestAnimationFrame Loop]
    P --> Q[TimelineView Track Translation]
    P --> R[NowPlayingHero & Chord Diagrams]
    P --> S[WaveformDisplay Seek Position]
```

---

## 📁 Repository Structure

```text
├── public/
│   ├── essentia-wasm.web.wasm   # Essentia WebAssembly DSP binary
│   └── songs/                   # Built-in sample benchmark audio tracks
├── src/
│   ├── app/
│   │   ├── globals.css          # Design system, theme tokens, and glassmorphism styling
│   │   ├── layout.js            # App shell with OpenGraph metadata and font configuration
│   │   └── page.js              # Main studio controller and audio state orchestrator
│   ├── components/
│   │   ├── AnalysisBadges.js    # Key, BPM, meter, and unique chord count badges
│   │   ├── ChordChart.js        # High-res SVG guitar chord diagrams and voicings
│   │   ├── ChordSheetView.js    # Measure-aligned chord sheet grid
│   │   ├── Header.js            # App branding header
│   │   ├── NowPlayingHero.js    # Live chord card with beat pulse and upcoming preview
│   │   ├── PlayerControls.js    # Transport buttons, waveform scrubbing, and time readouts
│   │   ├── SectionMarkers.js    # Song structure pills and loop controls
│   │   ├── SettingsBar.js       # Transpose, voicing difficulty, and playback speed controls
│   │   ├── TimelineView.js      # 60fps horizontal scrolling timeline track
│   │   ├── UploadZone.js        # Drag-and-drop zone and quick sample song loaders
│   │   ├── Visualizer.js        # Audio metronome beat indicator
│   │   └── WaveformDisplay.js   # Interactive waveform seeking and section overlay
│   └── lib/
│       ├── audioWorker.js       # Web Worker that initializes Essentia WASM
│       ├── analyzeAudio.js      # Audio analysis shared by the worker and offline tests
│       ├── benchmarkSongs.js    # Ground-truth metadata for benchmark audio tracks
│       ├── chordTemplates.js   # Legacy reference templates (deprecated in favor of workerDSP.js)
│       ├── musicTheory.js       # Unified music theory, enharmonic transposition & Roman numerals
│       └── workerDSP.js         # Production DSP engine: calibrated templates, Viterbi HMM & smoothing
├── scripts/
│   ├── run_benchmark.js         # Chord vocabulary, key and tempo on ten recordings
│   ├── test_accuracy.js         # Timed predictions on generated audio and the demo
│   └── test_invariants.js       # Fast mathematical, DSP, and music theory invariant test suite
├── package.json
└── next.config.mjs              # Webpack WASM polyfill configuration
```

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v20.19.0 or Node.js 24 LTS recommended, required by Next.js 16)
- `npm`, `pnpm`, or `yarn`

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/cadence.git
   cd cadence
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Launch the development server:
   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your web browser.

---

## 🧪 Testing & Benchmarks

Both checks use the same audio analysis code as the browser. Run them from the project root.

- **npm test** checks music theory and chart behavior, then runs the demo and generated recordings through Essentia. Each timed score measures the fraction of the clip where the chord matches the reference at that instant. The suite covers inversions, fast changes, seventh chords, low volume, rests and background noise.
- **npm run benchmark** evaluates up to 180 seconds of each of the ten bundled songs. It reports the mean per-song F1 for distinct chord names before and after default chart simplification. It also checks key and tempo. The song annotations have no timestamps, so this score cannot measure timing or chord order.

```bash
npm test
npm run benchmark
```

---

## 🛠️ Built With

| Layer | Technologies |
| :--- | :--- |
| **Framework** | [Next.js 16](https://nextjs.org/) (App Router, React 19) |
| **Audio Processing** | [Tone.js](https://tonejs.github.io/), [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API) |
| **Audio DSP & MIR** | [Essentia.js](https://mtg.github.io/essentia.js/) (WASM / C++ port), Web Workers |
| **Music Theory** | [Tonal](https://github.com/tonaljs/tonal) |
| **Icons & Styling** | [Lucide React](https://lucide.dev/), Modern Vanilla CSS Design System |

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<p align="center">
<a href="https://iambgx.in">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/BGx-11/BGx-11/main/assets/brand/author-dark.svg">
    <img src="https://raw.githubusercontent.com/BGx-11/BGx-11/main/assets/brand/author-light.svg" height="32" alt="BGx">
  </picture>
</a>
</p>
