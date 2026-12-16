# NEBULIX 2.0 — launch audit

Date: December 2026. All checks were run in headless Chromium (software WebGL) at desktop
(1440×900, 1280×800) and phone sizes (390×844, 360×740, 844×390 landscape).
Not tested on physical phones or in Safari/Firefox (only Chromium is available in the build environment).

## Functionality (automated, all passing)

| Area | Checks |
|---|---|
| Command bar | Dropdowns open/close; ArrowDown opens and focuses the first item; Enter selects; Escape closes and returns focus; outside click closes; phone menu fits the screen |
| Control Center | Star density, nebula, background brightness, bloom, labels, orbits, constellations, atmosphere, true scale; quality (pixel-ratio cap), rendering, effects, anti-aliasing (context recreated without MSAA), 30 fps limiter; zoom, rotate, reset, focus, camera speed, auto-rotate, follow; play/pause, speed, reverse, time travel (JD verified); motion, contrast, intro; persistence across reload; reset to defaults |
| Entrance | Full sequence on first visit; Skip; short sequence for returning visitors with "Continue in …"; Off enters directly; reduced motion shows no animation |
| Info cards | Compact / Details / Explorer; drag on larger screens, kept inside the window; favourite star; moons; related objects |
| Tools | Size comparison; distance on 27 Aug 2003 Earth–Mars = 0.3727 AU / 55.76 million km (matches the published closest approach) |
| Black hole explorer | Viewing angle and brightness drive the shader uniforms |
| Screenshot | Saves a PNG of the 3D view (through Claude's save capability inside the preview) |
| Layers | All 7 layers load on demand and draw; loading indicator appears while a layer downloads |
| Failure handling | No WebGL 2 → clear message with Reload; render crash → error boundary with Reload; lost GPU context → view rebuilds itself |

Test scripts are kept with the session notes; `scripts/verify-data.cjs` is in the repository.

## Accessibility

* axe-core 4.10 (WCAG 2.0/2.1 A and AA rules): **0 violations** on the entrance, the main view, an open menu,
  all five Control Center tabs and an Explorer card.
* Colour contrast over translucent glass cannot be computed automatically (axe lists it as "needs review"), so
  the text tokens were checked by calculation against the darkest and lightest surfaces:
  primary 18.6:1, body 12.5:1, secondary 7.9:1, tertiary 5.4:1 (4.6:1 on glass), gold accent 10.2:1. The previous
  tertiary grey was 2.7:1 and has been replaced.
* Touch targets in new controls are 40–44 px; switches, segmented controls and sliders have accessible names
  and roles (switch, radiogroup, tablist, menu); focus is always visible (gold outline).
* Reduced motion (system or in-app), reduced transparency and increased contrast all have a response.

## Scientific data (scripts/verify-data.cjs)

* Planet radii, orbital periods and rotation periods, and the radii and periods of the Moon, Io, Europa, Ganymede,
  Callisto and Titan, against NASA planetary fact sheets: worst difference 0.063 %.
* The app's planet positions (JPL approximate Keplerian elements) against the astronomy-engine ephemeris (VSOP87),
  42 Earth–planet distances from 1850 to 2049: mean difference 0.022 %, worst 0.14 % (Saturn, 1900).
* Illustrative items are labelled as such in the interface (generated moon surfaces, the black hole disk settings,
  enlarged Solar System in the motion layer, generated cosmic-web filaments).

## Performance

* Every layer except the landing Solar System is now loaded on demand (each 2–13 kB of app code).
  The first load is still about 1.8 MB of JavaScript (about 540 kB gzipped): almost all of it is three.js,
  React Three Fiber and the post-processing library, which the first scene needs.
* Adaptive quality lowers the resolution when the frame rate drops, without flashes; graphics settings
  can cap resolution, switch effects off and limit to 30 fps.
* Layer geometry is released when leaving a layer (no growth across visits); WebGL contexts are not leaked when
  the canvas is rebuilt (one canvas, stable memory across repeated rebuilds).

## Known limits and recommendations before a public launch

1. Test on real devices: an older Android phone, an iPhone in Safari and in the Claude app, an iPad.
2. Safari and Firefox were not tested here; run the same flows there.
3. Changing anti-aliasing rebuilds the 3D view (a brief reload of the scene).
4. Not built, because the renderer has no such feature: shadows, ambient-light level.
5. A full per-object 3D "explorer" view does not exist; Explorer mode gives camera actions, moons and related objects.
6. Live ISS data and sensors (location, motion) need the site to be opened directly, not inside the Claude preview.
7. ~~Fill in the `[YOUR NAME]` placeholders~~ Done: the project is MIT licensed, © Forman Ullah.
