# Port to Webflow

The markup is written the way a Webflow build exports, so each block maps to a Webflow element with
the same class. Nothing here needs a Webflow plan to read; building it needs a Webflow site
(Basic plan or higher for custom code, CMS plan for the collections).

## Structure and classes

- **Client-First** naming: `padding-global`, `padding-section-large`, `heading-style-h1/h2/display`, `text-size-medium/large`, plus `component_element` classes (`nav_component`, `work-tile_art`, `service-row_button`).
- Variables (Webflow Variables panel): colours `paper #F2EDE4`, `ink #111111`, `tomato #FF4A1C`, `cobalt #2340FF`, `lime #E6FF4F`; spacing 4/8/12/16/24/32/48/64/96/128.
- Combo classes for accents: `is-tomato`, `is-cobalt`, `is-lime`, `is-ink` set `--accent`; one per case study.
- **Symbols:** `partials/header.html` (Nav), `partials/footer.html` (Footer), `partials/icons.html` + `partials/sprite.html` (an Embed holding the SVG sprite), `partials/head.html` (Site settings > Head code).
- Fonts: upload the four WOFF2 files in `public/fonts/` as custom fonts (Clash Display as a variable font, weight 200–700).

## CMS collections

| Collection | Fields | Used by |
|---|---|---|
| **Projects** (24) | Name, Slug, Client (text), City (text), Year (number), Discipline (option: Motion identity / Title sequence / Launch film / Broadcast package), Accent (option: tomato / cobalt / lime), Motif (option: orb, rings, wave, bars, spiral, burst, grid, stripes, twin, type), Motif word (text, for `type`), Tile shape (option: portrait / landscape / square), Summary (plain text), Brief (plain text), Idea (plain text), Stat 1–3 value + label (6 text fields), Featured (switch), Reel loop (video link or file, optional, replaces the generated art) | Home canvas + list table, Work grid, Project template page |
| **Journal** (3+) | Name, Slug, Date, Read time (text), Tag (option), Accent (option), Motif (option), Motif word (text), Dek (plain text), Body (rich text) | Home journal list, Journal index, Journal template |
| **Team** (6) | Name, Role, Since (number), Fact (plain text), Accent (option), Halftone image, Colour image | Studio strip |
| **Services** (4) | Name, One-liner, Body, Deliverables (rich text list), Timeline and price (text), Accent (option), Sticker (option: burst, star, spiral, arrow, squiggle, scribble, asterisk, play) | Services accordion (a static list is fine too) |
| **Clients** (12) | Name, Glyph (option), Style (option: clash / serif / sans) | Marquee rows |

Bind canvases with custom attributes: `data-art` = Project slug, `data-variant` optional. The engine reads accent and motif from the attributes in the Webflow build (swap `specOf()` in `art-manager.js` to read `data-accent`, `data-motif`, `data-word` from the element instead of `data.js`).

## Interactions: what is GSAP custom code, what is native

| Interaction | Webflow | Notes |
|---|---|---|
| Loader 000→100, dot screen, wipe | **Custom code** (canvas + GSAP) | Needs `html.is-loading` set in Head code before paint |
| Hero letter weight wobble | **Custom code** | Variable-font `wght` per letter; a native IX2 can't track per-letter distance |
| Showreel play/pause, offscreen pause | **Custom code** | Upload the client's real reel; canvas painting keeps LCP on the headline |
| Infinite drag canvas (wrap, momentum, keys, focus pan) | **Custom code** | `work-canvas.js`; Collection List items are the tiles |
| Hover plays a tile loop | **Custom code** | If the client prefers video loops, use Webflow Background Video in the tile and play/pause in the same handlers |
| Tile → case study Flip | **Custom code** (GSAP Flip) | Free since the Webflow acquisition |
| Halftone cursor, magnetic buttons | **Custom code** | Fine pointers only |
| Services row flood + sticker pop | **Native** (CSS hover states) | Could also be an IX2 Mouse Hover; panel open/close uses GSAP height for smoothness, a native Dropdown/IX2 works too |
| Clients marquee tied to scroll velocity | **Custom code** | A plain looping marquee can be a native IX2 if velocity isn't wanted |
| Team colour reveal mask | **Custom code** sets `--mx/--my/--r`; the mask itself is CSS | |
| Work filter + Flip re-layout | **Custom code** (GSAP Flip) | Or Finsweet CMS Filter with its own animation |
| Footer letters bounce | **Custom code** (ScrollTrigger) | Could be an IX2 Scroll Into View with a bounce ease |
| Mexico City clock, copy email + toast | **Custom code** | |
| Lenis smooth scroll | **Custom code** | lerp 0.1; off for reduced motion |
| Form | **Native** Webflow Form | Keep the budget chips as radio buttons; set the success message |

Load order in Webflow: GSAP is available as a site-level toggle (Site settings > GSAP); add ScrollTrigger and Flip there, then paste `main.js` logic (bundled, ~80 KB gzip total with Lenis) in the footer custom code, or host the Vite bundle and add one `<script type="module">`.
