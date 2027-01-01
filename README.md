# NeuroFlow v2

Free, open-source focus music and ambient sound studio. Built for deep work, calm evenings, restful sleep, and quiet presence — no subscription, no account, and 100% offline-capable.

## What's New in v2

- **4 Core Sound Pillars** — *Focus*, *Relax*, *Sleep*, and *Meditate*, each with its own curated sub-modes and calm visual palette.
- **16 Sensory Worlds** — *Velvet Study*, *Midnight Library*, *Kyoto Rain*, *Cedar Hearth*, *Nordic Mist*, *Glass Observatory*, *Warm Vinyl*, *Driftwood Shore*, *Alpine Dusk*, *Amber Lounge*, *Silent Orbit*, *Solstice Pond*, *Low Tide*, *Lantern Courtyard*, *Pine Canopy*, and *Deep Submergence*.
- **Sound Studio Mixer (10 Layers)** — Blend *Neural Pulse*, *Brown Noise*, *Soft Air*, *Felt Piano*, *Ambient Pad*, *Rain*, *Ocean*, *Wind & Trees*, *Hearth & Vinyl*, and *Sub-Bass Drone* with Mute, Solo, Reset, Shuffle, and Save Custom Mix.
- **Gentle Rhythmic Pulse** — Adjustable *Low / Med / High* pulse intensity that works over regular speakers as well as headphones, plus optional stereo blend and soft 3D orbital drift.
- **Session Timer & Sanctuary Mode** — Open-Ended, Countdown (`15–90 min` or custom), and Focus Cycles (`25/5`, `50/10`, `90/20`) with automatic transition chimes and a fullscreen distraction-free Sanctuary view.
- **Signal Lab** — Real-time view switching between Waveform, Spectrum, and Pulse Shape.
- **Guided Breathing** — *Box (4-4-4-4)*, *Physiological Sigh*, *4-7-8 Sleep*, *Coherent (5.5-5.5)*, and custom timing synced smoothly to the central orb.
- **Private Session History & Flow Card** — Local-only stats, 7-day chart, and downloadable PNG summary card.
- **Cross-Platform** — One relative-path build powers Web/PWA, Electron desktop apps (Windows, macOS, Linux), and Capacitor Android APKs.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play / Pause |
| `M` | Mute / Unmute |
| `1` – `4` | Switch pillar (`Focus`, `Relax`, `Sleep`, `Meditate`) |
| `F` | Toggle Sanctuary fullscreen mode |
| `S` | Open / close Sound Studio Mixer |
| `B` | Open / close Guided Breathing |
| `L` | Open / close Signal Lab |
| `Esc` | Close active drawer/modal or exit Sanctuary mode |

## Local Development

```bash
npm install
npm run dev
```

Build and preview the production bundle:

```bash
npm run typecheck
npm run build
npm run preview
```

Verify the Electron entry syntax:

```bash
npm run check:electron
```

## Releases & Packaging

- **Web / PWA:** Deploy `dist/` to any static HTTPS host (uses relative `./` paths and offline service worker caching).
- **Desktop (Electron):** Manual workflow in `.github/workflows/build-desktop.yml` packages Windows portable `.exe`, macOS `.dmg`, and Linux `.AppImage` onto the `v2.0.0` [GitHub Release](https://github.com/redotwithapineapple/Neuroflow/releases).
- **Android (Capacitor):** Manual workflow in `.github/workflows/build-android.yml` builds and uploads the `NeuroFlow-Android-v2-Standalone` APK artifact.

## License

MIT License — see [LICENSE](LICENSE).
