// HTML renderers for CMS-style lists. In Webflow each of these is a Collection List bound to
// the collection named in docs/webflow-port.md. Used by the Vite plugin (<!-- @data name -->) and
// by gen-pages.mjs for the case-study and journal templates.
import { PROJECTS, SERVICES, CLIENTS, TEAM, JOURNAL, TYPES, STUDIO } from '../src/js/data.js';
import { FLAGSHIPS, stingFigure, demoFigure } from './flagships.mjs';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmtDate = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
export const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${name}"/></svg>`;

// tile geometry: a 6 x 4 plane with jittered cells, so the canvas never looks like a grid
const SHAPES = { portrait: [4, 5], landscape: [16, 10], square: [1, 1] };

export function workTiles() {
  return PROJECTS.map((p, i) => {
    const [aw, ah] = SHAPES[p.shape];
    return `<a class="work-tile is-${p.accent}" href="/work/${p.slug}/" data-tile="${i}" data-shape="${p.shape}" style="--ar:${aw}/${ah}" data-cursor="play">
  <div class="work-tile_art"><canvas class="work-tile_canvas" data-art="${p.slug}" aria-hidden="true"></canvas></div>
  <div class="work-tile_cap"><span class="work-tile_title">${esc(p.title)}</span><span class="work-tile_meta">${esc(p.type)} · ${p.year}</span></div>
</a>`;
  }).join('\n');
}

export function workTable() {
  return `<table class="work-table">
  <caption class="sr-only">All 24 projects</caption>
  <thead><tr><th scope="col">Project</th><th scope="col">Client</th><th scope="col">Discipline</th><th scope="col">Year</th></tr></thead>
  <tbody>
${PROJECTS.map((p) => `    <tr class="is-${p.accent}"><th scope="row"><a href="/work/${p.slug}/" class="work-table_link"><span class="swatch" aria-hidden="true"></span>${esc(p.title)}</a></th><td>${esc(p.client)}</td><td>${esc(p.type)}</td><td>${p.year}</td></tr>`).join('\n')}
  </tbody>
</table>`;
}

export function workGrid() {
  return `<ul class="work-grid" role="list" data-grid>
${PROJECTS.map((p, i) => `  <li class="work-grid_item" data-type="${esc(p.type)}">
    <a class="work-card is-${p.accent}" href="/work/${p.slug}/" data-cursor="play">
      <div class="work-card_art"><canvas data-art="${p.slug}" data-variant="${i % 3}" aria-hidden="true"></canvas></div>
      <div class="work-card_body">
        <h2 class="work-card_title">${esc(p.title)}</h2>
        <p class="work-card_summary">${esc(p.summary)}</p>
        <p class="work-card_meta"><span>${esc(p.type)}</span><span>${esc(p.client)}, ${esc(p.city)}</span><span>${p.year}</span></p>
      </div>
    </a>
  </li>`).join('\n')}
</ul>`;
}

export function workFilters() {
  const counts = Object.fromEntries(TYPES.map((t) => [t, PROJECTS.filter((p) => p.type === t).length]));
  return `<div class="filters" role="group" aria-label="Filter projects by discipline">
  <button class="chip" aria-pressed="true" data-filter="all">All <span class="chip_count">${PROJECTS.length}</span></button>
${TYPES.map((t) => `  <button class="chip" aria-pressed="false" data-filter="${esc(t)}">${esc(t)} <span class="chip_count">${counts[t]}</span></button>`).join('\n')}
</div>`;
}

// each open service points at the work: its strongest project and how many there are
const SVC_TYPE = { 'Motion identity': 'Motion identity', 'Title sequences': 'Title sequence', 'Launch films': 'Launch film', 'Broadcast & live': 'Broadcast package' };
function seenIn(s) {
  const type = SVC_TYPE[s.title];
  const list = PROJECTS.filter((p) => p.type === type);
  const p = list[0];
  return `<div class="service-row_seen">
        <a class="seen_card" href="/work/${p.slug}/" data-cursor="play"><span class="seen_art"><canvas data-art="${p.slug}" data-variant="0" aria-hidden="true"></canvas></span><span class="seen_label">Seen in</span><span class="seen_title">${esc(p.title)}</span></a>
        <a class="seen_all" href="/work/?type=${encodeURIComponent(type)}" data-cursor="link">All ${list.length} ${esc(type.toLowerCase())} projects ${icon('arrow-right')}</a>
      </div>`;
}

export function services() {
  return SERVICES.map((s, i) => `<div class="service-row is-${s.accent}" data-service>
  <h3 class="service-row_heading">
    <button class="service-row_button" aria-expanded="false" aria-controls="svc-${i}" id="svc-btn-${i}" data-cursor="link">
      <span class="service-row_num">0${i + 1}</span>
      <span class="service-row_title">${esc(s.title)}</span>
      <span class="service-row_line">${esc(s.line)}</span>
      <span class="service-row_plus" aria-hidden="true"></span>
    </button>
  </h3>
  <svg class="sticker service-row_sticker" aria-hidden="true"><use href="#st-${s.sticker}"/></svg>
  <div class="service-row_panel" id="svc-${i}" role="region" aria-labelledby="svc-btn-${i}" hidden>
    <div class="service-row_panel-inner">
      <p class="service-row_body">${esc(s.body)}</p>
      <ul class="service-row_list">${s.deliverables.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
      <p class="service-row_meta">${esc(s.meta)}</p>
      ${seenIn(s)}
    </div>
  </div>
</div>`).join('\n');
}

const MARKS = ['bars', 'tv', 'disc', 'drop', 'route', 'grid', 'burst', 'ring', 'orbit', 'pot', 'peak', 'sun'];
export function marquee(dir) {
  const list = dir === 'a' ? CLIENTS.slice(0, 6) : CLIENTS.slice(6);
  const marks = dir === 'a' ? MARKS.slice(0, 6) : MARKS.slice(6);
  const items = list.map((c, i) => `<li class="marquee_item wordmark is-clash"><svg class="wordmark_glyph" viewBox="0 0 24 24" aria-hidden="true"><use href="#m-${marks[i]}"/></svg>${esc(c)}</li>`).join('');
  // the list is rendered twice for a seamless loop; the copy is hidden from AT
  return `<div class="marquee" data-marquee="${dir}"><ul class="marquee_track" role="list">${items}</ul><ul class="marquee_track" aria-hidden="true">${items}</ul></div>`;
}

export function team() {
  return TEAM.map((m, i) => {
    const slug = m.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]+/g, '-');
    return `<li class="team-card is-${m.accent}">
  <div class="team-card_photo" data-reveal>
    <img class="team-card_img is-halftone" src="/media/team/${slug}-ht.webp" alt="" width="640" height="800" loading="lazy" decoding="async">
    <img class="team-card_img is-colour" src="/media/team/${slug}.webp" alt="Portrait of ${esc(m.name)}" width="640" height="800" loading="lazy" decoding="async">
  </div>
  <h3 class="team-card_name">${esc(m.name)}</h3>
  <p class="team-card_role">${esc(m.role)} <span class="aside">since ${m.since}</span></p>
  <p class="team-card_fact">${esc(m.fact)}</p>
</li>`;
  }).join('\n');
}

export function journalCards(limit = 3, headingLevel = 3) {
  return JOURNAL.slice(0, limit).map((j) => `<li class="journal-card is-${j.accent}">
  <a class="journal-card_link" href="/journal/${j.slug}/" data-cursor="link">
    <div class="journal-card_art"><canvas data-art-journal="${j.slug}" aria-hidden="true"></canvas></div>
    <p class="journal-card_meta"><span class="tag">${esc(j.tag)}</span><time datetime="${j.date}">${fmtDate(j.date)}</time><span>${esc(j.read)}</span></p>
    <h${headingLevel} class="journal-card_title">${esc(j.title)}</h${headingLevel}>
    <p class="journal-card_dek">${esc(j.dek)}</p>
  </a>
</li>`).join('\n');
}

const INKS = { tomato: ['Tomato', '#FF4A1C'], cobalt: ['Cobalt', '#2340FF'], lime: ['Highlighter', '#E6FF4F'] };
// motion rules per discipline: [easing name, cubic-bezier, reveal, loop, rest]
const RULES = {
  'Motion identity': ['Expo out', [0.16, 1, 0.3, 1], '1.2 s reveal', '4 s loop', 'one move every 7.5 s at rest'],
  'Title sequence': ['Quint in-out', [0.83, 0, 0.17, 1], 'cards cut on the beat', '2.4 s average hold', 'nothing moves between cards'],
  'Launch film': ['Back out', [0.34, 1.56, 0.64, 1], '12 fps, on purpose', '0.5 s per idea', 'end frame held 3 s'],
  'Broadcast package': ['Quart in-out', [0.76, 0, 0.24, 1], '12-frame transitions', '8 s idents', 'live layers ease, never cut'],
};
const DELIV = { 'Motion identity': 0, 'Title sequence': 1, 'Launch film': 2, 'Broadcast package': 3 };
const ROLES = ['Creative direction', 'Animation', 'Type and mark', '3D and compositing', 'Production', 'Sound and edit'];
function curve([x1, y1, x2, y2]) {
  // the easing drawn as a path in a 200 x 120 box, with its handles
  const X = (v) => (20 + v * 160).toFixed(1), Y = (v) => (110 - v * 90).toFixed(1);
  return `<svg class="ease_svg" viewBox="0 0 200 130" aria-hidden="true"><path class="ease_axis" d="M20 110H180M20 110V10"/><path class="ease_handle" d="M${X(0)} ${Y(0)}L${X(x1)} ${Y(y1)}M${X(1)} ${Y(1)}L${X(x2)} ${Y(y2)}"/><circle class="ease_dot" cx="${X(x1)}" cy="${Y(y1)}" r="3.5"/><circle class="ease_dot" cx="${X(x2)}" cy="${Y(y2)}" r="3.5"/><path class="ease_path" d="M${X(0)} ${Y(0)}C${X(x1)} ${Y(y1)} ${X(x2)} ${Y(y2)} ${X(1)} ${Y(1)}"/></svg>`;
}
function caseSystem(p) {
  const inkHex = INKS[p.accent][1], inkName = p.inkName || INKS[p.accent][0];
  const [eName, bez, reveal, loop, rest] = RULES[p.type];
  const sv = SERVICES[DELIV[p.type]];
  const i = PROJECTS.indexOf(p);
  // a different lead each time: the credits rotate through the six of us, production always included
  const lead = [0, 1, 2, 3, 5][i % 5];
  const crew = [lead, ...[0, 1, 2, 3, 5].filter((k) => k !== lead && (k + i) % 2 === 0).slice(0, 2), 4].map((k, j) => [j === 0 ? 'Lead, ' + ROLES[k].toLowerCase() : ROLES[k], TEAM[k].name]);
  const mark = String(p.mark || p.title).replace(/\n/g, ' ');
  return `  <section class="section_case-system padding-section-medium is-${p.accent}" aria-labelledby="system-title">
    <div class="padding-global">
      <h2 id="system-title" class="case-text_label">The system</h2>
      <div class="system_grid">
        <div class="system_block">
          <h3 class="system_head">Inks</h3>
          <ul class="system_inks" role="list">
            <li><span class="system_swatch" style="background:${inkHex}"></span><span>${inkName}</span><span class="system_hex">${inkHex}</span></li>
            <li><span class="system_swatch" style="background:#111111"></span><span>Press black</span><span class="system_hex">#111111</span></li>
            <li><span class="system_swatch is-paper" style="background:#F2EDE4"></span><span>Uncoated paper</span><span class="system_hex">#F2EDE4</span></li>
          </ul>
        </div>
        <div class="system_block">
          <h3 class="system_head">${FLAGSHIPS[p.slug] ? 'The mark at rest' : 'Wordmark'}</h3>
          ${FLAGSHIPS[p.slug]
            ? stingFigure(p.slug, { cls: 'is-system', bare: true, label: `The ${p.title} mark at rest`, attrs: p.slug === 'museo-del-ruido' ? 'data-still="44" data-lines="40"' : `data-start="${{ 'sonido-norte': 6.9, 'la-ultima-cena': 6.7, 'orbita-fm': 6.4 }[p.slug]}" data-paused data-lines="40"` })
            : `<p class="system_mark">${esc(mark)}</p>`}
          <p class="system_note">${esc(p.face)}.${FLAGSHIPS[p.slug] ? ' Drawn in code, so every size and state is the same file.' : ' Shown here in the studio’s print face; the delivered mark holds down to 16 px.'}</p>
        </div>
        <div class="system_block">
          <h3 class="system_head">Motion rules</h3>
          <figure class="ease">${curve(bez)}<figcaption>${eName}, cubic-bezier(${bez.join(', ')})</figcaption></figure>
          <ul class="system_rules" role="list"><li>${reveal}</li><li>${loop}</li><li>${rest}</li></ul>
        </div>
        <div class="system_block">
          <h3 class="system_head">Delivered</h3>
          <ul class="system_list" role="list">${sv.deliverables.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
          <h3 class="system_head is-second">Credits</h3>
          <dl class="system_credits">${crew.map(([r, n]) => `<div><dt>${r}</dt><dd>${esc(n)}</dd></div>`).join('')}</dl>
        </div>
      </div>
    </div>
  </section>`;
}

// the routes we did not take: two other motion motifs, each with the reason it lost
const ROUTE_NOTE = {
  orb: ['Read as a planet, not as this client.', 'Lovely light, nothing to own.'], rings: ['Read as a signal icon, not a name.', 'Too calm for the brief.'],
  wave: ['Too soft for what they sell.', 'Pretty, and forgettable by the second loop.'], bars: ['Looked like a chart.', 'Too busy at small sizes.'],
  spiral: ['Hypnotic for two seconds, then dizzy.', 'Fell apart under 64 px.'], burst: ['Shouted on every frame.', 'Too much like a sale sticker.'],
  grid: ['Looked like a spreadsheet.', 'Too rigid for the people behind it.'], stripes: ['Fine at 4 seconds, tiring at 40.', 'Read as a warning sign.'],
  twin: ['Two of anything reads as a couple.', 'Needed a story it did not have.'], type: ['Just the name, no idea behind it.', 'Safe, and the client said so.'],
};
const ROUTE_POOL = ['rings', 'grid', 'wave', 'burst', 'spiral', 'stripes', 'orb', 'twin'];
function routes(p, i) {
  const pool = ROUTE_POOL.filter((m) => m !== p.motif);
  const a = pool[i % pool.length], b = pool[(i * 3 + 2) % pool.length] === a ? pool[(i + 1) % pool.length] : pool[(i * 3 + 2) % pool.length];
  const cell = (motif, variant, tag, title, note, extra = '') => `        <li class="route${extra}"><div class="route_art"><canvas data-art="${p.slug}" data-motif="${motif}" data-variant="${variant}" data-t="${(1.1 + variant * 0.7).toFixed(1)}" aria-hidden="true"></canvas></div><p class="route_tag">${tag}</p><p class="route_title">${title}</p><p class="route_note">${note}</p></li>`;
  return `  <section class="section_case-routes" aria-labelledby="routes-title">
    <div class="padding-global">
      <h2 id="routes-title" class="drafts_label">Routes we pitched</h2>
      <ol class="routes_row" role="list">
${cell(a, (i + 1) % 3, 'Route A', a, ROUTE_NOTE[a][i % 2], ' is-cut')}
${cell(b, (i + 2) % 3, 'Route B', b, ROUTE_NOTE[b][(i + 1) % 2], ' is-cut')}
        <li class="route is-chosen"><div class="route_art"><canvas data-art="${p.slug}" data-layer="mark" data-variant="${i % 3}" data-t="2.2" data-live aria-hidden="true"></canvas></div><p class="route_tag">Route C · chosen</p><p class="route_title">${p.motif === 'type' ? 'the mark itself' : p.motif}</p><p class="route_note">${esc(p.face)}.</p></li>
      </ol>
    </div>
  </section>`;
}

function caseResults(p) {
  return `  <section class="section_results padding-section-medium is-${p.accent}" aria-labelledby="results-title">
    <div class="padding-global">
      <h2 id="results-title" class="results_label">Results</h2>
      <ul class="results_row" role="list">${p.stats.map(([v, l]) => `<li class="results_stat"><span class="results_value">${esc(v)}</span><span class="results_text">${esc(l)}</span></li>`).join('')}</ul>
    </div>
  </section>`;
}
function caseNext(p) {
  const i = PROJECTS.indexOf(p);
  const next = PROJECTS[(i + 1) % PROJECTS.length];
  return `  <nav class="section_next" aria-label="Next project">
    <a class="next_link is-${next.accent}" href="/work/${next.slug}/" data-cursor="play">
      <span class="next_art"><canvas data-art="${next.slug}" data-variant="1" aria-hidden="true"></canvas></span>
      <span class="next_label">Next project</span>
      <span class="next_title">${esc(next.title)}</span>
      <span class="next_meta">${esc(next.type)} · ${next.year}</span>
    </a>
  </nav>`;
}

export function caseBody(p) {
  const i = PROJECTS.indexOf(p);
  if (FLAGSHIPS[p.slug]) return FLAGSHIPS[p.slug](p, { system: caseSystem(p), results: caseResults(p), next: caseNext(p) });
  const kind = p.type === 'Motion identity' ? 'in its resting loop' : p.type === 'Title sequence' ? 'title card' : p.type === 'Launch film' ? 'end frame' : 'ident sting';
  return `<article class="case" data-case="${p.slug}">
  <header class="section_case-hero is-${p.accent}">
    <div class="case-hero_art" data-flip-target><canvas data-art="${p.slug}" data-layer="plain" data-live aria-hidden="true"></canvas></div>
    <div class="padding-global">
      <a class="case_back" href="/work/" data-cursor="link">${icon('arrow-left')} All work</a>
      <h1 class="case_title heading-style-h1">${esc(p.title)}</h1>
      <p class="case_summary text-size-large">${esc(p.summary)}</p>
      <dl class="case_meta">
        <div><dt>Client</dt><dd>${esc(p.client)}</dd></div>
        <div><dt>City</dt><dd>${esc(p.city)}</dd></div>
        <div><dt>Discipline</dt><dd>${esc(p.type)}</dd></div>
        <div><dt>Year</dt><dd>${p.year}</dd></div>
      </dl>
    </div>
  </header>
  <section class="section_case-text padding-section-medium" aria-label="The project">
    <div class="padding-global"><div class="case-text_grid">
      <h2 class="case-text_label">The brief</h2><p class="case-text_body text-size-medium">${esc(p.brief)}</p>
      <h2 class="case-text_label">The idea</h2><p class="case-text_body text-size-medium">${esc(p.idea)}</p>
    </div></div>
  </section>
  <section class="section_case-frames" aria-label="Frames">
    <div class="padding-global"><div class="case-frames_grid">
      <figure class="case-frame is-wide"><canvas data-art="${p.slug}" data-layer="mark" data-variant="1" data-t="0.6" data-live aria-hidden="true"></canvas><figcaption><span>01</span> The ${esc(p.title)} mark, ${kind}</figcaption></figure>
      <figure class="case-frame"><canvas data-art="${p.slug}" data-layer="plain" data-variant="2" data-t="1.7" aria-hidden="true"></canvas><figcaption><span>02</span> ${esc(p.source)}</figcaption></figure>
      <figure class="case-frame"><canvas data-art="${p.slug}" data-motif="${p.motif}" data-word="${esc(p.word || '')}" data-variant="${(i + 1) % 3}" data-t="2.9" data-live aria-hidden="true"></canvas><figcaption><span>03</span> The motion loop on its own, ${p.motif === 'type' ? 'type as texture' : 'no photo'}</figcaption></figure>
    </div></div>
  </section>
${routes(p, i)}
${p.process ? `  <section class="section_case-process padding-section-medium" aria-labelledby="process-title">
    <div class="padding-global"><div class="case-text_grid">
      <h2 id="process-title" class="case-text_label">How it got made</h2>
      <div class="case-text_body text-size-medium">${p.process.map((t) => `<p>${esc(t)}</p>`).join('')}</div>
    </div></div>
  </section>
` : ''}${caseSystem(p)}
${caseResults(p)}
${caseNext(p)}
</article>`;
}

export function journalBody(j) {
  const others = JOURNAL.filter((x) => x !== j);
  return `<article class="post is-${j.accent}">
  <header class="post_header padding-global">
    <a class="case_back" href="/journal/" data-cursor="link">${icon('arrow-left')} Journal</a>
    <p class="journal-card_meta"><span class="tag">${esc(j.tag)}</span><time datetime="${j.date}">${fmtDate(j.date)}</time><span>${esc(j.read)} read</span></p>
    <h1 class="post_title heading-style-h2">${esc(j.title)}</h1>
    <p class="post_dek text-size-large">${esc(j.dek)}</p>
  </header>
  <div class="post_art padding-global"><canvas data-art-journal="${j.slug}" data-live aria-hidden="true"></canvas></div>
  <div class="post_body padding-global"><div class="post_rich text-rich-text">
    ${j.body.map((para, k) => `<p>${esc(para)}</p>${j.demo && k === j.demoAt ? `\n    ${demoFigure(j.demo)}` : ''}`).join('\n    ')}
  </div></div>
  <aside class="post_more padding-global" aria-labelledby="more-title">
    <h2 id="more-title" class="results_label">More from the journal</h2>
    <ul class="journal_list" role="list">${journalCards(3, 3).split('</li>').filter((c) => !c.includes(`/journal/${j.slug}/`) && c.trim()).map((c) => c + '</li>').join('')}</ul>
  </aside>
</article>`;
}

export const DATA = {
  'work-tiles': workTiles,
  'work-table': workTable,
  'work-grid': workGrid,
  'work-filters': workFilters,
  services,
  'marquee-a': () => marquee('a'),
  'marquee-b': () => marquee('b'),
  team,
  journal: () => journalCards(3),
  'journal-all': () => journalCards(10, 2),
  'project-count': () => String(PROJECTS.length),
  booking: () => STUDIO.booking,
  'reel-hero': () => stingFigure('reel', { cls: 'is-herocard', label: 'Studio reel: the Sonido Norte, La Última Cena, Órbita FM and Museo del Ruido stings, cut together', bare: true, attrs: 'data-defer data-lines="40" data-noslug data-chapter-link' }).replace('</figure>', `  <button class="hero_reel-toggle" type="button" aria-pressed="false" data-sting-play data-reel-toggle data-cursor="link">${icon('pause')}<span class="sr-only" data-label>Pause</span></button>\n</figure>`),
  'reel-band': () => stingFigure('reel', { cls: 'is-band', label: 'Reel 2026: four flagship stings cut together', attrs: 'data-lines="64" data-chapter-link', caption: `Now playing: <a class="reel_now" href="/work/sonido-norte/" data-now data-cursor="link"><span data-now-name>Sonido Norte</span>: open the case ${icon('arrow-right')}</a>` }),
};
export { esc, stingFigure };
