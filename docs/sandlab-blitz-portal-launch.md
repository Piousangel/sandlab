# Sandlab Blitz — Portal Launch Checklist (CrazyGames Basic Launch / Poki / itch.io)

Standalone 15-second falling-sand chain-reaction arcade build derived from Sandlab's elemental physics table.

## Build & Package Commands

```bash
# Build & verify standalone portal bundle (outputs to dist-blitz-portal/)
pnpm build:blitz-portal

# Build & export upload-ready ZIP artifact (outside git repo)
node scripts/build-blitz-portal.mjs --zip /Users/hyunseok/projects/sandlab-game/media/sandlab-blitz/sandlab-blitz-portal.zip
```

## Portal Technical Requirements Checklist

- [x] **16:9 Full-Canvas Responsive Layout**: Verified with `overflowX === 0` at `1280×720`, `1440×900`, `768×1024`, and `390×844`; all interactive touch targets ≥ 44×44 px.
- [x] **100% Offline Self-Contained Bundle**: Relative `./assets/` paths (`index.html`, `assets/blitz.js`, `assets/blitz.css`), zero external API calls, zero external fonts, zero external links.
- [x] **Zero Ads / Login / Tracking**: No AdSense, no analytics beacons, no sign-up walls, no external domain branding.
- [x] **Bundle Size Budget**: `< 0.3 MB` total (< 2 MB target, well under Poki 8 MB and CrazyGames 50 MB / 250 MB limits).
- [x] **CPU 60 FPS Cross-Browser Compatibility**: Deterministic 320×180 cellular automata on Canvas 2D — works on Chrome, Safari, Firefox, Edge, mobile webviews, and headless browsers without WebGPU requirements.
- [x] **Incognito / Sandboxed Iframe Safe**: All `localStorage` reads/writes wrapped in `try/catch`; WebAudio synth safely no-ops when muted or blocked; respects `prefers-reduced-motion`.
- [x] **Challenge Replay Without External Links**: Supports both `?blitz=<seed>&drops=<encoded>` query replay and portal-safe `BLITZ:<arena>:<drops>:<score>` challenge codes with 1-tap **Beat This Score (Remix)**.

## CrazyGames Basic Launch Submission Metadata

- **Title**: `Sandlab Blitz` *(alt: `Chain Sand Blitz` / `15s Powder Blitz`)*
- **Short Description (~100 chars)**:
  `Place 1–3 elemental triggers, hit IGNITE, and watch 15 seconds of chain-reaction sand chaos.`
- **Long Description**:
  `Sandlab Blitz is a fast 15-second falling-sand chain-reaction arcade game. Scout 10 handcrafted fortresses — powder keeps, timber dams, acid silos, oil foundries, and frozen citadels — plus a fresh Daily Blitz seed every day. Place 1 to 3 triggers (Fire, Bomb, Acid, Lava, Water), hit IGNITE, and rack up ×1 to ×10 chain combos as gunpowder vaults explode, acid melts metal girders, and lava floods timber towns. Instant 0.2s restart (R) and shareable challenge codes let you chase 3-star runs.`
- **Category**: Arcade / Physics / Destruction
- **Tags**: `physics`, `falling sand`, `destruction`, `chain reaction`, `arcade`, `15 seconds`, `casual`, `explosion`
- **Controls**:
  - Click / Tap canvas: Place trigger drop (tap existing drop or right-click to remove)
  - `1`–`4` or Bottom Dock: Switch elemental trigger tool
  - `IGNITE!` (`Space` / `Enter`): Detonate placed triggers and start 15s chain reaction
  - `Instant: ON/OFF`: Auto-ignite immediately on final drop placement
  - `R` or `↻`: Instant 0.2s restart
  - `🔊 / 🔇`: Toggle WebAudio synth SFX

## itch.io Upload Checklist

1. Create project → Kind of project: **HTML**.
2. Upload `sandlab-blitz-portal.zip` and check **"This file will be played in the browser"**.
3. Viewport dimensions: `1280 × 720`, enable **Fullscreen button** and **Mobile friendly**.
4. Upload the 3 captured 16:9 action screenshots from `media/sandlab-blitz/`.
