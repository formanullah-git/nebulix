# Nebulix: Cosmos 3D Explorer

A real-time 3D journey from your own night sky to the edge of the observable universe,
built with React Three Fiber. Seven layers span about twenty orders of magnitude.

## Scales

| # | Scale | What you see |
|---|-------|--------------|
| 1 | **My Sky** | The real sky above a chosen city (or your location): 41,000 Hipparcos stars, constellation lines, the Milky Way, and the Sun, Moon (with its phase) and planets at their computed positions. Day and night sky, twilight, live altitude/direction and rise/set times. |
| 2 | **Solar System** | Sun, 8 planets + Pluto and 6 major moons from JPL orbital elements; real global maps of Mercury, Venus (cloud tops), Mars, Jupiter, Saturn (and its ring structure), Uranus, Neptune and the Moon (NASA LRO); NASA Earth imagery with real rotation, cloud layer and city lights; real Moon position; solar and lunar eclipses with their true shadows; Halley and Encke with ion and dust tails; Voyager 1 & 2 along their real flyby paths; JWST at L2; the ISS. A **True scale** toggle shows real distances and sizes. |
| 3 | **Solar System in Motion** | The whole Solar System travelling around the Milky Way while every planet keeps orbiting the Sun, so each one traces a spiral (helix) through the galaxy. The existing Solar System is reused unchanged inside one parent group that follows the Sun's galactic orbit (26,000 ly, 230 km/s, bobbing through the disk), tilted ~60° to the galactic plane as in reality. Sgr A* marked at the centre (label only: it is far too small to see at this scale), a narrated 6-step story, and a panel with two clearly labelled clocks (planet clock and a faster galactic clock). |
| 4 | **Stellar Neighbourhood** | 23 nearby stars from catalogue RA/Dec/distance, with known exoplanet systems (Proxima, Barnard's Star, TRAPPIST-1 and more). |
| 5 | **Milky Way** | A ~150k-particle barred spiral with dust lanes and star-forming regions, landmarks at their real galactic positions, and a ray-traced black hole at Sagittarius A* (gravitational lensing, Doppler-beamed accretion disk). |
| 6 | **Local Group** | Milky Way, Andromeda, Triangulum, the Magellanic Clouds and dwarf galaxies at real galactic coordinates. |
| 7 | **Observable Universe** | A generated cosmic web with redshift colouring, nearby superclusters, the Boötes Void, JADES-GS-z14-0 and the cosmic microwave background. |

## Features

- **Entrance: your cosmic address**: your city (from the device time zone, no permission asked), Earth, Solar System, Orion Arm, Milky Way, Local Group, Laniakea and the observable universe, each with its real size. Tap a line to start in that layer. A live counter shows how far the Sun has carried you around the galaxy since the page opened (230 km/s). Press and hold to launch: the view spins up while you hold, then flies in.
- **NEBULIX 2.0 interface**: a floating Liquid Glass command bar (Explore, Navigate, View, Language, Settings, Controls) with accessible dropdowns (arrow keys, Escape, outside click, focus return); on phones it collapses to Search, Controls and one Menu.
- **Control Center** (Controls button): every control drives the real renderer or simulation.
  - Camera: zoom, rotate, reset, focus selected, auto-rotate, camera speed, follow selected object.
  - Visual: star density (keeps the brightest stars), nebula visibility, background brightness, bloom, labels, orbits, constellation lines, planet atmosphere, true scale.
  - Simulation: play/pause, speed, reverse, jump to now, time travel by date (1800 to 2050, the range of the orbital elements).
  - Graphics: quality (pixel-ratio cap), rendering mode, effects level, anti-aliasing, frame-rate cap (30 fps limiter).
  - Preferences: language, opening animation (full, short, off), motion (system, reduced, full), high contrast, reset. Everything is saved on the device.
  - Not offered because the renderer has no such feature: shadows, ambient-light level.
- **Cinematic entrance**: darkness and stars, an orbital ring and wordmark, a light sweep, then the universe; the address, tonight's sky and the live counter are one tap away. Full on a first visit, short on return, skippable, off in settings, and absent with reduced motion.
- **Info cards**: Compact (two key figures), Details, and Explorer (related objects); draggable on larger screens.
- **Favourites and recently viewed**: star any object; both lists appear under Navigate and in search.
- **Compare and measure**: object sizes drawn to scale (NASA mean radii), and real distances between Solar System bodies on the current date (astronomy-engine, VSOP87), with light travel time.
- **Planet explorer**: Explorer mode on a planet card adds camera moves, its moons and the comparison tools; the Sgr A* card adds an (illustrative) black hole explorer.
- **Screenshot**: save the 3D view as a PNG (More menu or photo mode).
- **Launch audit**: see LAUNCH_AUDIT.md; `node scripts/verify-data.cjs` checks the astronomical data against NASA values and an ephemeris.
- **Guided tour** (T): 13 narrated stops from your city to the CMB.
- **Tonight in your sky** (entrance): Moon phase, which bright planets are up, Venus as morning star or evening star, and sunset, for the city of your time zone. Computed on the device with astronomy-engine.
- **Share your cosmic address**: a 1080×1350 image with your address and the live kilometre count, through the phone's share sheet (or downloaded).
- **Continue where you left off**: returning visitors get a quicker entrance and a link back to the last layer.
- **Point at the sky (AR)** in My Sky on phones: the view follows the phone's motion sensors.
- **Light time machine**: nearby stars show the year their light set off, with an event from that year.
- **If the Sun were a football**: a scale model on the Sun's card (Earth a 2 mm peppercorn 24 m away; the nearest star ~6,350 km away).
- **Live ISS**: position, height and speed on Earth's card and a marker in My Sky when it is above your horizon (from wheretheiss.at; hidden when the feed can't be reached).
- **Read-aloud tour**: the guided tour can be read aloud with the device's own English voice, where one is installed.
- **Search** (/ or Ctrl K): find any object in any scale.
- **Share links**: "Copy link" opens the app at the same object and time (`?focus=saturn&t=2027-03-01T12:00Z`).
- **Eclipse finder**: jump to the next solar or lunar eclipse and watch the shadow move.
- **Photo mode** (P), **ambient generative soundtrack** (M), **adaptive quality**, **installable PWA** with offline support.
- **Labels: all / main / off** (L or the tag button). Overlapping names give way to the more important one (Sun, then planets, then other objects, moons and minor bodies), so the view never piles up.
- **Phone layout**: compact top bar with a menu, a single layer switcher, info cards that start small and expand with a tap or swipe, and the camera keeps the focused object centred in the space the panels leave free. Landscape phones use the same layout.
- **No strobing at high speed**: moons that would jump a large part of their orbit each frame fade out smoothly instead of flashing, and the camera tracks their planet.

## Controls

- **Drag** to orbit (in My Sky: look around), **right-drag** to pan, **scroll** to zoom
- Touch: **one finger** to turn, **pinch** to zoom, **two fingers** to move
- **Scroll past the edge** of a scale to travel to the next one
- **Click** any object or label to fly to it; the camera follows it
- Keyboard: `1–7` scales, `−`/`=` step scale, `[`/`]` cycle objects, `/` search, `T` tour, `Esc` back,
  `H` home, `Space` pause, `←`/`→` speed, `R` reverse, `N` now, `L`/`O`/`C` labels/orbits/cinematic,
  `S` true scale, `P` photo mode, `M` sound, `F` full screen, `?` help

## Develop

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # type-check + production build to dist/
npm run preview
npm run build:sky    # regenerate star/constellation data from d3-celestial (already committed)
```

The router uses hash history so the static build works on any host or sub-path. Set
`VITE_HISTORY=browser` for clean URLs on a host with SPA fallback, or `VITE_HISTORY=memory` for sandboxed embeds.

### Deploy to GitHub Pages

`.github/workflows/deploy.yml` builds and publishes `dist/` on every push to `main`. In the repository's
**Settings → Pages**, set **Source** to **GitHub Actions**.

## Structure

```
src/
  routes/index.tsx              → renders <CosmosShell/>
  components/layout/            → UI: top bar, scale ladder, side panel, time controls, tour, search, overlays, labels
  components/cosmos/            → R3F: canvas, camera rig, sky, real stars, galaxy, black hole, point clouds
    solar/                      → Sun, planets, Earth, moons, rings, comets, spacecraft, orbits, belts
    scenes/                     → My Sky, Neighbourhood, Milky Way, Local Group, Universe
    shaders/                    → GLSL (noise, planet surfaces, Earth, effects)
  data/                         → scales, planets, comets, spacecraft, stars, deep-sky objects, tour, catalogue
  data/generated/               → constellation and bright-star data (from scripts/build-sky-data.mjs)
  i18n/                         → English UI strings
  lib/                          → orbital mechanics, sky & eclipse astronomy, coordinates, generators, audio, deep links
  store/cosmos.ts               → zustand app state
public/
  data/stars.json               → 41,411 stars (flat array: RA, Dec, magnitude, B−V)
  textures/                     → NASA Earth day/night images; planets/ → planet and Moon maps (2k desktop, 1k phones)
  sw.js, manifest.webmanifest   → offline support / install
```

## Accuracy notes

- Solar System sizes and distances are compressed by default (distance ∝ a^0.6, radius ∝ √r); positions and orbits are real. Use **True scale** to see the real proportions.
- Earth's rotation follows sidereal time and the Moon uses its real geocentric position, so eclipses happen on their real dates. The Moon's distance is compressed for display, but eclipse shadows are computed at true scale.
- In My Sky the Moon is drawn about three times larger than it appears.
- Milky Way arm geometry is an artistic model; landmark positions are real.
- Observable-universe distances are square-root compressed; filaments are generated, not mapped.
- Voyager paths are drawn through their real flyby positions and dates (straight between encounters).
- Solar System in Motion: the Solar System is drawn ~160,000× larger than true scale relative to the galaxy, and
  the galactic clock is sped up (more so as you zoom out). Both clocks and the real speed are shown on screen.
  The Sun's orbit is centred on the galaxy's centre of mass. Fermi bubbles and Sgr A* are not drawn there
  (invisible to the eye / far too small at galaxy scale); they are described in the info panel.

## License

Copyright © 2026 [YOUR NAME]. All rights reserved.

The source is published for viewing only. Copying, modifying, redistributing or using this
project (or any part of it) requires written permission. See [LICENSE](LICENSE).

Third-party libraries, fonts, images, code and data keep their own licenses. See [CREDITS.md](CREDITS.md)
(also shown in the app under "Credits & data sources").
