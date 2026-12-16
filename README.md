<div align="center">

# Nebulix

### Cosmos 3D Explorer

**A real-time 3D journey from your own night sky to the edge of the observable universe.**
Seven layers, about twenty orders of magnitude, running in your browser.

[**Launch the live demo**](https://formanullah-git.github.io/nebulix/) · [Report a bug](../../issues/new/choose) · [Request a feature](../../issues/new/choose) · [Discussions](../../discussions)

[![Live demo](https://img.shields.io/badge/demo-live-2b3038?style=flat-square&logo=googlechrome&logoColor=white)](https://formanullah-git.github.io/nebulix/)
[![CI](https://img.shields.io/github/actions/workflow/status/formanullah-git/nebulix/ci.yml?branch=main&style=flat-square&label=build)](../../actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/github/license/formanullah-git/nebulix?style=flat-square&color=2b3038)](LICENSE)
[![Stars](https://img.shields.io/github/stars/formanullah-git/nebulix?style=flat-square&color=2b3038)](../../stargazers)
[![Forks](https://img.shields.io/github/forks/formanullah-git/nebulix?style=flat-square&color=2b3038)](../../network/members)
[![Issues](https://img.shields.io/github/issues/formanullah-git/nebulix?style=flat-square&color=2b3038)](../../issues)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-2b3038?style=flat-square)](CONTRIBUTING.md)

![Nebulix solar system view](docs/images/solar-system.jpg)

</div>

## Why Nebulix

Most space visualisers show one thing: a planetarium, or a solar system, or a galaxy. Nebulix connects them.
Start with the real sky above your city, then keep zooming out through the Solar System, nearby stars, the
Milky Way and the Local Group, all the way to the cosmic web, in one continuous, scientifically grounded
experience that works on desktop and phone with nothing to install.

- **Real data**: 41,411 Hipparcos stars, JPL orbital elements, NASA imagery, an ephemeris-checked Moon and planets.
- **Real time**: positions follow the clock. Travel through time from 1800 to 2050.
- **Fast and private**: runs entirely in your browser, no account, installable offline PWA.
- **Open source**: MIT licensed. Fork it, learn from it, build on it.

## Screenshots

| Entrance | Milky Way |
|---|---|
| ![Entrance screen](docs/images/landing.jpg) | ![Milky Way scale](docs/images/milky-way.jpg) |

## The seven scales

| # | Scale | What you see |
|---|-------|--------------|
| 1 | **My Sky** | The real sky above a chosen city (or your location): 41,000 Hipparcos stars, constellation lines, the Milky Way, and the Sun, Moon (with its phase) and planets at computed positions. Day and night sky, twilight, live altitude and direction, rise and set times. |
| 2 | **Solar System** | Sun, 8 planets plus Pluto and 6 major moons from JPL orbital elements; real global maps of the planets and the Moon (NASA); Earth with real rotation, clouds and city lights; solar and lunar eclipses with true shadows; Halley and Encke with ion and dust tails; Voyager 1 and 2 along their real flyby paths; JWST at L2; the ISS. A **True scale** toggle shows real distances and sizes. |
| 3 | **Solar System in Motion** | The whole Solar System travelling around the Milky Way while every planet keeps orbiting the Sun, tracing a helix through the galaxy (26,000 ly, 230 km/s). A narrated 6-step story and two clearly labelled clocks. |
| 4 | **Stellar Neighbourhood** | 23 nearby stars from catalogue RA, Dec and distance, with known exoplanet systems (Proxima, Barnard's Star, TRAPPIST-1 and more). |
| 5 | **Milky Way** | A ~150k-particle barred spiral with dust lanes, landmarks at real galactic positions, and a ray-traced black hole at Sagittarius A* (gravitational lensing, Doppler-beamed accretion disk). |
| 6 | **Local Group** | The Milky Way, Andromeda, Triangulum, the Magellanic Clouds and dwarf galaxies at real galactic coordinates. |
| 7 | **Observable Universe** | A generated cosmic web with redshift colouring, nearby superclusters, the Boötes Void, JADES-GS-z14-0 and the cosmic microwave background. |

## Features

- **Cosmic address entrance**: your city, Earth, Solar System, Orion Arm, Milky Way, Local Group, Laniakea and
  the observable universe, each with its real size, plus a live counter of how far the Sun has carried you.
- **Guided tour** (`T`): 13 narrated stops from your city to the cosmic microwave background, optionally read aloud.
- **Tonight in your sky**: Moon phase, which bright planets are up, and sunset for your time zone, computed on-device.
- **Time travel**: pause, reverse, change speed, or jump to any date between 1800 and 2050.
- **Eclipse finder**: jump to the next solar or lunar eclipse and watch the shadow move.
- **Compare and measure**: object sizes to scale and real distances with light travel time.
- **Search** (`/` or `Ctrl K`) across every scale, **favourites** and **recently viewed**.
- **Share links**: "Copy link" reopens the same object and time (`?focus=saturn&t=2027-03-01T12:00Z`).
- **Photo mode** (`P`), screenshot to PNG, shareable cosmic-address card.
- **Point at the sky (AR)** in My Sky on phones, using the device's motion sensors.
- **Control Center**: camera, star density, bloom, labels, orbits, quality, frame-rate cap, language, motion and
  high-contrast settings, all saved on the device.
- **Accessible and adaptive**: keyboard navigation, reduced-motion support, adaptive quality, phone layout.
- **Installable PWA** with offline support and an ambient generative soundtrack (`M`).

## Controls

| Input | Action |
|---|---|
| Drag / right-drag / scroll | Orbit (look around in My Sky) / pan / zoom |
| One finger / pinch / two fingers | Turn / zoom / move (touch) |
| Scroll past the edge of a scale | Travel to the next scale |
| Click an object or label | Fly to it; the camera follows |
| `1`–`7`, `-` / `=` | Jump to a scale, step scale |
| `[` / `]` | Cycle objects |
| `/` or `Ctrl K` | Search |
| `T` | Guided tour |
| `Space`, `←` / `→`, `R`, `N` | Pause, speed, reverse, jump to now |
| `L` / `O` / `C` | Labels, orbits, cinematic mode |
| `S`, `P`, `M`, `F`, `H`, `Esc`, `?` | True scale, photo mode, sound, full screen, home, back, help |

## Quick start

Requirements: [Node.js](https://nodejs.org) 22 or newer.

```bash
git clone https://github.com/formanullah-git/nebulix.git
cd nebulix
npm ci
npm run dev        # http://localhost:5173
```

```bash
npm run build      # type-check + production build to dist/
npm run preview    # serve the production build
npm run typecheck  # TypeScript only
npm run build:sky  # regenerate star and constellation data
node scripts/verify-data.cjs   # check astronomical data against NASA values
```

The router uses hash history, so the static build works on any host or sub-path. Set `VITE_HISTORY=browser`
for clean URLs on a host with SPA fallback, or `VITE_HISTORY=memory` for sandboxed embeds.

### Deploy your own copy

Fork the repository, then in **Settings → Pages** set **Source** to **GitHub Actions**.
[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) builds and publishes the site on every push to `main`.

## Tech stack

[React 19](https://react.dev) · [TypeScript](https://www.typescriptlang.org) · [Three.js](https://threejs.org) via
[React Three Fiber](https://r3f.docs.pmnd.rs) and [drei](https://github.com/pmndrs/drei) ·
[postprocessing](https://github.com/pmndrs/postprocessing) · custom GLSL shaders ·
[astronomy-engine](https://github.com/cosinekitty/astronomy) · [TanStack Router](https://tanstack.com/router) ·
[Zustand](https://github.com/pmndrs/zustand) · [Tailwind CSS](https://tailwindcss.com) · [Vite](https://vitejs.dev)

## Project structure

```
src/
  routes/                 route entry
  components/layout/      UI: top bar, scale ladder, panels, time controls, tour, search
  components/cosmos/      R3F: canvas, camera rig, sky, stars, galaxy, black hole
    solar/                Sun, planets, Earth, moons, rings, comets, spacecraft, orbits
    scenes/               My Sky, Neighbourhood, Milky Way, Local Group, Universe
    shaders/              GLSL (noise, planet surfaces, Earth, effects)
  data/                   scales, planets, comets, spacecraft, stars, deep-sky objects, tour
  i18n/                   UI strings
  lib/                    orbital mechanics, sky and eclipse astronomy, coordinates, audio, deep links
  store/                  Zustand app state
public/
  data/stars.json         41,411 stars
  textures/               NASA Earth and planet maps (2k desktop, 1k phones)
scripts/                  data generation and verification
docs/images/              README screenshots
```

## Accuracy notes

- Solar System sizes and distances are compressed by default; positions and orbits are real. Use **True scale**
  for real proportions.
- Earth's rotation follows sidereal time and the Moon uses its real geocentric position, so eclipses fall on their
  real dates.
- Milky Way arm geometry is an artistic model; landmark positions are real. Observable-universe filaments are
  generated, not mapped.
- See [LAUNCH_AUDIT.md](LAUNCH_AUDIT.md) for the full verification notes and known limits.

## Roadmap

Ideas open for contribution (see [issues](../../issues) and [Discussions](../../discussions)):

- [ ] More languages (UI strings live in `src/i18n/`)
- [ ] Per-object 3D explorer view
- [ ] More exoplanet systems and deep-sky objects
- [ ] Testing on more devices and browsers (Safari, Firefox, older Android)
- [ ] Automated tests for the astronomy library

## Contributing

Contributions of every size are welcome: bug reports, accuracy fixes, translations, documentation and code.
Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md), then pick an issue or open a
discussion. Questions? Ask in [Discussions](../../discussions).

## Support the project

If Nebulix is useful or inspiring to you:

- ⭐ **Star the repository** so others can find it
- 🍴 **Fork it** and build something of your own
- 📣 **Share** the [live demo](https://formanullah-git.github.io/nebulix/) with friends, teachers and students
- 🐛 **Report bugs** and suggest ideas
- 🤝 **Contribute** code, data or translations

## Sponsorship and collaboration

Interested in sponsoring Nebulix, partnering on a project, or using it in a school, museum, company or
research setting? You are very welcome to get in touch. Sponsors and collaborators can be credited in this
README with their permission.

Reach out through any of these (use the **Sponsor** button at the top of this repository, or the links below):

- ✉️ [Email: formanullahsamin@gmail.com](mailto:formanullahsamin@gmail.com)
- 💼 [LinkedIn](https://www.linkedin.com/in/forman-ullah-5a1733378/)
- 🐦 [X (@formansamin)](https://x.com/formansamin)
- 🌐 [Portfolio](https://formanullah-git.github.io/)
- 💬 [GitHub Discussions](../../discussions)

## Credits

Built on open-source software and published scientific data (NASA, JPL, ESA/Hipparcos, d3-celestial and more).
Every source and its license is listed in [CREDITS.md](CREDITS.md), and shown in the app under
"Credits & data sources".

## License

Nebulix is released under the [MIT License](LICENSE) © 2026 Forman Ullah.
Third-party libraries, fonts, images and data keep their own licenses; see [CREDITS.md](CREDITS.md).

## Author

**Forman Ullah** · [Portfolio](https://formanullah-git.github.io/) ·
[LinkedIn](https://www.linkedin.com/in/forman-ullah-5a1733378/) · [X](https://x.com/formansamin) ·
[YouTube](https://youtube.com/@saminlab)
