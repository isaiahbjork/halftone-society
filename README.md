# Halftone Society

The website of a six-person motion and brand studio in Mexico City. Every thumbnail, case-study hero and reel frame is drawn in code and printed live through one halftone engine.

![Scrolling the home page: the headline, hover-to-play on the work canvas, and the studio portraits turning from dots to photos](docs/scroll.gif)

**Case study (62 s)** · click the frame to play

[![Halftone Society case study video, 62 seconds](docs/case-study-poster.jpg)](https://isaiahbjork.github.io/halftone-society/case-study.mp4)

**Live site:** https://isaiahbjork.github.io/halftone-society/

## What's inside

- **The headline moves.** "WE MAKE BRANDS MOVE" is set edge to edge at 22vw. On load the letters rise in a wave and a dot screen runs through them in reading order. Each letter then swells and thins with the cursor on Clash Display's variable weight axis.
- **Hover to play.** The home page holds 24 projects on an infinite canvas that wraps in both directions. You can drag it with momentum, use a trackpad or the arrow keys, or let it drift. Hovering a project plays its motion loop, and clicking flips the thumbnail into the case-study hero with GSAP Flip.
- **Four flagship stings, drawn in code.** Sonido Norte meters a live set on a nine-column LED grid, with an optional WebAudio drum machine. La Última Cena snatches a dish off the dinner table on every credit card. Órbita FM spirals two host dots into a wordmark and lets you add a guest. Museo del Ruido follows the noise in the room. Each player has play/pause, timecode and a scrub bar with cue points.
- **The work page.** It filters by discipline with a Flip re-layout and `?type=` deep links. The 24 case studies include four with their own bespoke layouts.
- **Portraits that develop under the cursor.** The team is printed as a dot screen, and a circular mask follows the pointer to reveal the photo. On touch screens the circle sweeps down each card instead.
- **Predictable scroll.** Lenis smoothing, one easing family and nothing scroll-jacked. Ink dot wipes run between pages.

## Screens

| Desktop | |
|---|---|
| ![Hero](docs/screens/desktop-1.jpg) | ![Work canvas](docs/screens/desktop-2.jpg) |
| ![Services](docs/screens/desktop-3.jpg) | ![Studio](docs/screens/desktop-4.jpg) |

| Mobile | | | |
|---|---|---|---|
| ![Hero](docs/screens/mobile-1.jpg) | ![Work](docs/screens/mobile-2.jpg) | ![Services](docs/screens/mobile-3.jpg) | ![Studio](docs/screens/mobile-4.jpg) |

## Stack

Vite 6, vanilla JavaScript (ES modules), GSAP 3 (ScrollTrigger, Flip) and Lenis. There is no framework and no video file: the whole site is under 3 MB.

## How it's built

- **One art engine** (`src/js/art.js`). A scalar field f(x, y, t) is printed as a rotated dot screen in one or two inks. The same engine draws the loader, every thumbnail, case hero, frame still and journal image, so the brand holds at any DPR.
- **Stings are timelines, not videos** (`src/js/stings/`). Vector shapes are drawn into a small offscreen plate and printed through the same screen every frame, with crisp type on top. All players share one 30 fps clock, render only while on screen, start after load, and pause when the tab is hidden.
- **Lazy canvases.** Canvases are sized and first drawn in `requestIdleCallback` as they near the viewport. Only hovered or on-screen canvases animate.
- **LCP is always text.** The reel draws into a `<canvas>`, so it can never become the LCP element. Only Clash Display is preloaded, the four font files total 51 KB (Latin subset), and fallbacks are metric-matched.
- **Pages from data.** `src/js/data.js` is the content model. `tools/templates.mjs` renders collection lists into `<!-- @data -->` slots, and `tools/gen-pages.mjs` writes the 24 case-study pages and the journal posts before every build. The header and footer are `<!-- @include -->` partials.
- **Webflow-ready markup.** The class names follow Client-First and the data is shaped like CMS collections. [`docs/webflow-port.md`](docs/webflow-port.md) maps every block, collection and interaction to its Webflow equivalent.
- **Reduced motion and keyboard.** `prefers-reduced-motion` turns off the loader, Lenis, the cursor, idle drift, the marquee and autoplay, and shows still frames instead. The canvas is a focusable region that pans with the arrow keys, and List view is a real `<table>`.

## Performance

Lighthouse 12.8, mobile, on the live home page (measured 2026-12-06, median of three runs):

| Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|
| 100 | 100 | 100 | 100 | 1.4 s | 20 ms | 0 |

## Run locally

```bash
npm ci
npm run dev      # generates the case-study and journal pages, then starts Vite
npm run build    # writes dist/ with base /halftone-society/
```

`tools/deploy.sh` publishes the build to `gh-pages`.

## Credits

The project photos are Unsplash images (Unsplash License), printed through the halftone engine. The team portraits are AI-generated and are not real people. Fonts: Clash Display and Switzer (Indian Type Foundry, ITF Free Font License) and Instrument Serif (SIL OFL). The full list is in [CREDITS.md](CREDITS.md).

Designed and built by [Isaiah Bjorklund](https://isaiahbjork.com).
