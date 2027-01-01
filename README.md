# NeuroFlow v2

Free, open-source focus music and ambient sound studio. Built for deep work, calm evenings, restful sleep, and quiet presence — core soundscapes, all 48 worlds, the 10-layer mixer, breathing pacer, and 11 themes are free forever with no login wall.

## Highlights

- **4 Core Sound Pillars:** *Focus*, *Relax*, *Sleep*, and *Meditate*, each with curated sub-modes and fluid crossfading color palettes.
- **48 Sensory Worlds (8 Categories):** *Deep Study & Architecture*, *Rain & Storm*, *Water & Shores*, *Forest & Open Air*, *Warm Interiors & Cozy*, *Analog, Vinyl & Cafe*, *Sanctuary & Acoustic*, and *Cosmic, Drone & Pure Noise* — with search, mood tags, favorites, recently played, Surprise Me, and shareable mix codes.
- **Living Atmosphere & 6 Orb Visualizers:** 8 real-time backdrop scenes (*Aurora Silk*, *Rain on Glass*, *Ember & Dust*, *Stardust Drift*, *Water Caustics*, *Forest Mist*, *Gradient Drift*, *Pure OLED*) paired with 6 reactive orb renderers (*Liquid Aura*, *Harmonic Rings*, *Constellation*, *Pulse Horizon*, *Lotus Mandala*, *Minimal Core*) and expanding note/breath ripples.
- **Studio-Balanced Audio Engine:** Carved low-end EQ (mud dip at 340 Hz, gentle HPF on non-bass stems, silky LP taming on air washes), forward felt piano / Rhodes 7th/9th/sus2 phrases, breathing harmonic pads, glassy chimes, crisp rain droplets & foaming waves, musical AM pulse (works on speakers without headphones), soft clipper, transparent compressor, and master limiter.
- **Sculpted 10-Layer Sound Studio Mixer:** Thick glowing pill faders, live per-stem activity meters, Mute / Solo / Lock toggles, 6 quick macro presets, Tone Warmth, Stereo Blend, Rhythm Clarity, and Musical Density.
- **Customize Studio:** 14 distinct themes, live Custom Color Builder, glass blur/opacity/radius/density/typography controls, 4 UI sound packs, 4 acoustic chime voices, and importable theme share codes.
- **AI Studio & Flow Club (Powered by Publik):** Optional `Sign in with publik` unlocks **Mood-to-Mix Composer**, **Live Mix Remixer**, **Multi-Phase Session Journeys**, **Brain Dump → Calm Focus Plan**, **Custom AI Ambient Backdrops**, plus Flow Club themes, orb skins, chime voices, and unlimited saved mixes. Zero AI voice narration or bedtime stories.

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
| `C` | Open / close Customize Studio |
| `A` | Open / close AI Studio |
| `Esc` | Close active drawer/modal or exit Sanctuary mode |

## Publik Server Setup (Vercel)

To activate live **Sign in with publik** and **AI Studio** on Vercel:
1. Enable `ai.chat` and `ai.image` for `neuroflow` on Publik.
2. Add these environment variables in your Vercel project settings (never commit secrets):
   - `PUBLIK_APP_TOKEN` — your app token (`pat_...`)
   - `PUBLIK_INSTALL_SECRET` — 32+ random characters used for AES-256-GCM encrypted `HttpOnly` session cookies
   - `PUBLIK_IMAGE_MODEL` *(optional)* — defaults to `openai/gpt-image-1`
   - `ALLOWED_ORIGINS` *(optional)* — comma-separated origins for Electron/Capacitor CORS
3. For Electron / Capacitor builds pointing at your deployed Vercel backend, set `VITE_API_BASE_URL=https://your-deployment.vercel.app` at build time.

## Local Development

```bash
npm install
npm run typecheck
npm run build
npm run preview
npm run check:electron
```

## License

MIT License — see [LICENSE](LICENSE).
