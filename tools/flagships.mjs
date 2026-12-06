// Bespoke case-study layouts for the four flagships. Each one is built around its own live sting
// (src/js/stings/*) and puts a different module where its story needs it, so no two read alike.
// The other twenty projects keep the shared template in templates.mjs.

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const DUR = { 'sonido-norte': 8, 'la-ultima-cena': 9, 'orbita-fm': 8, 'museo-del-ruido': 8, reel: 26.8 };
const tc = (t) => `00:${String(Math.floor(t)).padStart(2, '0')}:${String(Math.round((t % 1) * 25)).padStart(2, '0')}`;

// a player: canvas, play/pause, timecode, scrub bar with cue marks, optional toys and caption
export function stingFigure(slug, { cls = '', label = '', toys = '', caption = '', attrs = '', bare = false, cursor = '' } = {}) {
  const bar = bare ? '' : `
  <div class="sting_bar">
    <button class="sting_play" type="button" aria-pressed="false" data-sting-play data-cursor="link">${icon('pause')}<span class="sr-only" data-label>Pause</span></button>
    <span class="sting_tc" data-sting-tc>00:00:00</span>
    <div class="sting_timeline">
      <div class="sting_scrub" data-sting-scrub role="slider" tabindex="0" aria-label="Scrub through the sting" aria-valuemin="0" aria-valuemax="${DUR[slug]}" aria-valuenow="0" data-cursor="link"><span class="sting_track"><span class="sting_fill" data-sting-fill></span></span></div>
      <div class="sting_cues" data-sting-cues></div>
    </div>
    <span class="sting_dur">${tc(DUR[slug])}</span>
  </div>`;
  return `<figure class="sting ${cls}" data-sting="${slug}"${attrs ? ' ' + attrs : ''}>
  <div class="sting_screen"${cursor ? ` data-cursor="${cursor}"` : ''}><canvas class="sting_canvas" role="img" aria-label="${esc(label)}"></canvas></div>${bar}${toys ? `
  <div class="sting_toys">${toys}</div>` : ''}${caption ? `
  <figcaption class="sting_caption">${caption}</figcaption>` : ''}
</figure>`;
}
const chip = (toy, value, text, pressed) => `<button type="button" class="chip is-toy" data-toy="${toy}"${value != null ? ` data-value="${value}"` : ''} aria-pressed="${pressed}" data-cursor="link">${text}</button>`;
const toggle = (attr, on, off) => `<button type="button" class="chip is-toy" ${attr} aria-pressed="false" data-cursor="link">${icon(attr.includes('mic') ? 'mic' : attr.includes('sound') ? 'sound' : 'plus')}<span data-label>${off}</span></button>`;

function meta(p) {
  return `<dl class="case_meta">
        <div><dt>Client</dt><dd>${esc(p.client)}</dd></div>
        <div><dt>City</dt><dd>${esc(p.city)}</dd></div>
        <div><dt>Discipline</dt><dd>${esc(p.type)}</dd></div>
        <div><dt>Year</dt><dd>${p.year}</dd></div>
      </dl>`;
}
const back = `<a class="case_back" href="/work/" data-cursor="link">${icon('arrow-left')} All work</a>`;
function text(p, label = 'The project') {
  return `<section class="section_case-text padding-section-medium" aria-label="${label}">
    <div class="padding-global"><div class="case-text_grid">
      <h2 class="case-text_label">The brief</h2><p class="case-text_body text-size-medium">${esc(p.brief)}</p>
      <h2 class="case-text_label">The idea</h2><p class="case-text_body text-size-medium">${esc(p.idea)}</p>
    </div></div>
  </section>`;
}
function process(p, title = 'How it got made') {
  return `<section class="section_case-process padding-section-medium" aria-labelledby="process-title">
    <div class="padding-global"><div class="case-text_grid">
      <h2 id="process-title" class="case-text_label">${title}</h2>
      <div class="case-text_body text-size-medium">${p.process.map((t) => `<p>${esc(t)}</p>`).join('')}</div>
    </div></div>
  </section>`;
}
// a hidden canvas so the tile-to-case Flip still has a target to land on
const flipAnchor = () => '';

// ---------------- Sonido Norte: the meter first, then the two sizes it had to survive ----------------
function sonido(p, { system, results, next }) {
  const acts = [['Los Cerros', 96], ['Nora Vélez', 124], ['Sal de Uvas', 140]];
  return `<article class="case is-flag is-sonido" data-case="${p.slug}">
  <header class="section_case-hero is-flag-hero is-ink is-${p.accent}">
    ${flipAnchor(p)}
    <div class="padding-global">
      ${back}
      <div class="flag-head">
        <h1 class="case_title heading-style-h1">${esc(p.title)}</h1>
        <p class="case_summary text-size-large">${esc(p.summary)}</p>
      </div>
      ${stingFigure(p.slug, {
        cls: 'is-hero is-16x9', label: 'Sonido Norte ident: nine bars meter a live set, collapse into the icon, and the name lights up on a nine-column LED grid',
        toys: `<span class="sting_toys-label">Pick a set</span>${acts.map(([n, b], i) => chip('act', i, `${n} <span class="chip_count">${b}</span>`, i === 1)).join('')}${toggle('data-sting-sound', 'Sound off', 'Sound on')}<span class="sting_hint"><span class="tp">Move your cursor over it: the bars take your energy too.</span><span class="tt">Turn the sound on and switch sets: the bars follow the beat.</span></span>`,
      })}
      ${meta(p)}
    </div>
  </header>
  ${text(p)}
  <section class="section_flag-context padding-section-medium is-ink" aria-labelledby="ctx-title">
    <div class="padding-global">
      <div class="flag-split">
        <h2 id="ctx-title" class="heading-style-h2">18 metres<br>and 40 pixels</h2>
        <p class="flag-split_text">The same mark had to work on the main-stage LED wall and as a sticker in a phone story. So the logo is the meter, not a picture of one: at 18 metres you see the name meter the set; at 40 pixels the nine bars alone are still the festival.</p>
      </div>
      <div class="ctx_grid">
        <figure class="ctx_wall">
          <div class="ctx_stage">
            ${stingFigure(p.slug, { cls: 'is-wall', label: 'The ident on an 18-metre LED wall', bare: true, attrs: 'data-start="0.4" data-lines="40"' })}
            <div class="ctx_crowd" aria-hidden="true"></div>
          </div>
          <figcaption><span>18 m</span> Main-stage wall, 2.6 mm pixel pitch, headline set</figcaption>
        </figure>
        <figure class="ctx_phone">
          <div class="ctx_device">
            <canvas data-art="${p.slug}" data-layer="plain" data-variant="2" aria-hidden="true"></canvas>
            <div class="ctx_story-top" aria-hidden="true"><span></span><span></span><span></span></div>
            ${stingFigure(p.slug, { cls: 'is-sticker', label: 'The 40-pixel story sticker: the nine bars alone', bare: true, attrs: 'data-mode="icon" data-lines="24" data-dpr="3"' })}
            <p class="ctx_story-text" aria-hidden="true">¿Quién va el sábado?</p>
          </div>
          <figcaption><span>40 px</span> Story sticker, the icon on its own</figcaption>
        </figure>
      </div>
    </div>
  </section>
  ${process(p)}
${system}
${results}
${next}
</article>`;
}

// ---------------- La Última Cena: the sequence, the credits that drive it, the drafts, the timing ----------------
const CENA_CARDS = [[0, 'Canal Prisma presenta', 'Napkin', 'The knife'], [1, 'Ana Robles', 'Plate one', 'A glass'], [2, 'Joaquín Lara', 'Plate two', 'The bread'], [3, 'Música: Tere Gaona', 'Plate three', 'The candle'], [4, 'Fotografía: Iker Montaño', 'Plate four', 'A glass'], [5, 'Escrita por Paula Ibarra', 'The platter', 'The forks'], [6, 'La Última Cena (title)', 'The platter', 'Every plate'], [7.4, 'La cuenta', 'The bill', 'Nothing: it stays']];
function cena(p, { system, results, next }) {
  const drafts = [
    ['Draft 2', 'The vault door', 'Competent, and skippable.', `<canvas data-art="${p.slug}" data-motif="rings" data-variant="2" data-t="1.4" aria-hidden="true"></canvas>`],
    ['Draft 4', 'Blueprints', 'Every heist show has these.', `<canvas data-art="${p.slug}" data-motif="grid" data-variant="1" data-t="0.6" aria-hidden="true"></canvas>`],
    ['Draft 6', 'Move to the table', 'The first scene of episode one.', stingFigure(p.slug, { bare: true, label: 'Draft 6: the empty table', attrs: 'data-start="0.05" data-paused data-lines="44"' })],
    ['Draft 9', 'The bill shows up', 'Now the sequence has a plot.', stingFigure(p.slug, { bare: true, label: 'Draft 9: the bill', attrs: 'data-start="8.4" data-paused data-lines="44"' })],
  ];
  // the music edit as a waveform: the brass hit at 0:47, and where the bill gag used to sit
  const bars = Array.from({ length: 104 }, (_, i) => { const x = i / 104; const env = 0.25 + 0.5 * Math.abs(Math.sin(x * 9.4)) * (0.6 + 0.4 * Math.sin(x * 31 + 1)); const hit = Math.exp(-(((x - 47 / 52) * 52) ** 2) / 0.8); return Math.min(1, env * 0.8 + hit * 0.9); });
  const wave = bars.map((v, i) => `<rect x="${(i * 9.6).toFixed(1)}" y="${(60 - v * 56).toFixed(1)}" width="5" height="${(v * 112).toFixed(1)}" rx="2.5"/>`).join('');
  const X = (s) => ((s / 52) * 1000).toFixed(1);
  return `<article class="case is-flag is-cena" data-case="${p.slug}">
  <header class="section_case-hero is-flag-hero is-${p.accent}">
    ${flipAnchor(p)}
    <div class="padding-global">
      ${back}
      <div class="flag-head is-wide">
        <h1 class="case_title heading-style-h1">${esc(p.title)}</h1>
        <p class="case_summary text-size-large">${esc(p.summary)}</p>
      </div>
    </div>
  </header>
  <section class="section_cinema" aria-label="The main titles">
    <div class="padding-global">
      ${stingFigure(p.slug, {
        cls: 'is-cinema is-16x9', label: 'La Última Cena main titles: credits on a dinner table, an object snatched on every card, the bill left at the end',
        toys: `<span class="sting_toys-label">Episode</span>${[1, 2, 3, 4, 5, 6, 7, 8].map((e) => chip('ep', e, String(e).padStart(2, '0'), e === 1)).join('')}<span class="sting_hint">Each episode snatches the table in a different order.</span>`,
      })}
      <ol class="cards_list" role="list">
${CENA_CARDS.map(([t, credit, on, gone], i) => `        <li><button type="button" class="cards_row" data-cue-for="${p.slug}" data-cue="${t}" data-cursor="link"><span class="cards_tc">${tc(t)}</span><span class="cards_credit">${esc(credit)}</span><span class="cards_on">on ${esc(on.toLowerCase())}</span><span class="cards_gone">${i < 7 ? 'Gone: ' + esc(gone.toLowerCase()) : esc(gone)}</span></button></li>`).join('\n')}
      </ol>
    </div>
  </section>
  ${meta(p).replace('<dl class="case_meta">', '<div class="padding-global"><dl class="case_meta is-tight">').replace(/<\/dl>$/, '</dl></div>')}
  ${text(p)}
  <section class="section_drafts-board padding-section-medium" aria-labelledby="drafts-title">
    <div class="padding-global">
      <div class="flag-split">
        <h2 id="drafts-title" class="heading-style-h2">14 drafts</h2>
        <p class="flag-split_text">Drafts one to five were about the heist. They looked fine, and you could skip them and lose nothing. Draft six moved onto the dinner table; draft nine found the plot.</p>
      </div>
      <ol class="board" role="list">
${drafts.map(([n, title, note, art], i) => `        <li class="board_card${i < 2 ? ' is-cut' : ''}"><div class="board_art">${art}</div><p class="board_num">${n}${i < 2 ? ' <span class="board_stamp">Cut</span>' : ''}</p><p class="board_title">${title}</p><p class="board_note">${note}</p></li>`).join('\n')}
      </ol>
    </div>
  </section>
  <section class="section_timing padding-section-medium" aria-labelledby="timing-title">
    <div class="padding-global">
      <div class="flag-split">
        <h2 id="timing-title" class="heading-style-h2">Six seconds<br>later</h2>
        <p class="flag-split_text">Drafts ten to fourteen were timing. The bill gag moved from 0:41 to 0:47, to land on the composer’s brass hit.</p>
      </div>
      <figure class="timing">
        <svg class="timing_svg" viewBox="0 -8 1000 150" role="img" aria-label="The music edit as a waveform: the bill gag moved from 41 seconds to 47 seconds, onto the brass hit">
          <g class="timing_wave" transform="translate(0,6)">${wave}</g>
          <line class="timing_old" x1="${X(41)}" x2="${X(41)}" y1="-6" y2="132"/><line class="timing_new" x1="${X(47)}" x2="${X(47)}" y1="-6" y2="132"/>
          <path class="timing_arrow" d="M${X(41)} 140 C ${X(43)} 150, ${X(45)} 150, ${X(47) - 6} 141"/>
        </svg>
        <figcaption class="timing_cap"><span class="timing_k is-old">0:41 Draft 9: the bill lands between beats</span><span class="timing_k is-new">0:47 Draft 14: on the brass hit</span></figcaption>
      </figure>
    </div>
  </section>
  ${process(p, 'Notes from the edit')}
${system}
${results}
${next}
</article>`;
}

// ---------------- Órbita FM: on-air monitor beside the story, then the sting library ----------------
function orbita(p, { system, results, next }) {
  const lib = [
    ['Station ID', 'data-start="5.4"'], ['Into the news', 'data-start="2.2"'], ['Guest in studio', 'data-start="5.9" data-guest'],
    ['Night show', 'data-start="4.9" data-night'], ['Traffic', 'data-start="0.45" data-night'], ['Back after this', 'data-start="3.0"'],
  ];
  return `<article class="case is-flag is-orbita" data-case="${p.slug}">
  <header class="section_case-hero is-flag-hero is-${p.accent}">
    ${flipAnchor(p)}
    <div class="padding-global">
      ${back}
      <div class="orbita_grid">
        <div class="orbita_copy">
          <h1 class="case_title heading-style-h1">${esc(p.title)}</h1>
          <p class="case_summary text-size-large">${esc(p.summary)}</p>
          ${meta(p).replace('case_meta', 'case_meta is-stack')}
        </div>
        <div class="orbita_monitor">
          <p class="monitor_label"><span class="monitor_dot" aria-hidden="true"></span>Programme out · Studio B</p>
          ${stingFigure(p.slug, {
            cls: 'is-monitor is-16x9', label: 'Órbita FM ident: two host dots spiral into orbit and become the o of a wordmark drawn stroke by stroke',
            toys: `${toggle('data-toy="guest" data-on="Guest leaves" data-off="Add a guest"', '', 'Add a guest')}${toggle('data-toy="night" data-on="Morning show" data-off="Night show"', '', 'Night show')}<span class="sting_hint">One dot per voice on air.</span>`,
          })}
        </div>
      </div>
    </div>
  </header>
  ${text(p)}
  <section class="section_library padding-section-medium is-${p.accent}" aria-labelledby="lib-title">
    <div class="padding-global">
      <div class="flag-split">
        <h2 id="lib-title" class="heading-style-h2">40 stings,<br>one orbit</h2>
        <p class="flag-split_text">Every sting is the same two dots doing a different job. Producers pick them from a live graphics template, eleven hours a day. Six of the forty: <span class="tp">hover</span><span class="tt">tap</span> to play.</p>
      </div>
      <ul class="library" role="list">
${lib.map(([n, a], i) => `        <li class="library_item">${stingFigure(p.slug, { bare: true, label: `Sting: ${n}`, attrs: `${a} data-hover data-lines="34"` })}<p class="library_name"><span>${String(i + 1).padStart(2, '0')}</span>${n}</p></li>`).join('\n')}
      </ul>
    </div>
  </section>
${system}
${results}
${next}
</article>`;
}

// ---------------- Museo del Ruido: the room drives the mark, then the tickets it printed ----------------
function ruido(p, { system, results, next }) {
  const tickets = [[38, 'Tue 14 Mar', 'Quiet morning, 9:40'], [61, 'Fri 17 Mar', 'School group, 11:15'], [77, 'Sat 18 Mar', 'Opening night, 20:30']];
  return `<article class="case is-flag is-ruido" data-case="${p.slug}">
  <header class="section_case-hero is-flag-hero is-${p.accent}">
    ${flipAnchor(p)}
    <div class="padding-global">
      ${back}
      <div class="flag-head is-wide">
        <h1 class="case_title heading-style-h1">${esc(p.title)}</h1>
        <p class="case_summary text-size-large">${esc(p.summary)}</p>
      </div>
    </div>
    ${stingFigure(p.slug, {
      cls: 'is-room', label: 'Museo del Ruido mark: concentric rings that spread and shake with the noise in the room, the decibel reading at the centre',
      toys: `<span class="sting_toys-label">Make some noise</span>${toggle('data-sting-mic', 'Stop microphone', 'Use my microphone')}<span class="sting_hint"><span class="tp">Or move your cursor fast over the rings.</span><span class="tt">Or drag a finger fast across the rings.</span> Nothing is recorded or sent.</span>`,
    })}
    <div class="padding-global">${meta(p)}</div>
  </header>
  ${text(p)}
  <section class="section_tickets padding-section-medium" aria-labelledby="tickets-title">
    <div class="padding-global">
      <div class="flag-split">
        <h2 id="tickets-title" class="heading-style-h2">Printed at<br>the day’s noise</h2>
        <p class="flag-split_text">Print freezes the rings at the lobby’s reading on the day the run goes to press, and every ticket carries the number. Three runs from opening week:</p>
      </div>
      <ul class="tickets" role="list">
${tickets.map(([db, day, note]) => `        <li class="ticket">
          <div class="ticket_art">${stingFigure(p.slug, { bare: true, label: `The mark frozen at ${db} decibels`, attrs: `data-still="${db}" data-lines="46"` })}</div>
          <div class="ticket_stub">
            <p class="ticket_name">Museo del Ruido</p>
            <p class="ticket_db">${db}<span>dB</span></p>
            <p class="ticket_day">${day}</p>
            <p class="ticket_note">${note}</p>
            <p class="ticket_adm">Admisión general · Puebla</p>
          </div>
        </li>`).join('\n')}
      </ul>
    </div>
  </section>
  ${process(p)}
${system}
${results}
${next}
</article>`;
}

// the same players, embedded in journal posts
export function demoFigure(slug) {
  const acts = [['Los Cerros', 96], ['Nora Vélez', 124], ['Sal de Uvas', 140]];
  const o = {
    'sonido-norte': { label: 'Sonido Norte meter, live', toys: `<span class="sting_toys-label">Pick a set</span>${acts.map(([n, b], i) => chip('act', i, `${n} <span class="chip_count">${b}</span>`, i === 1)).join('')}${toggle('data-sting-sound', 'Sound off', 'Sound on')}` },
    'orbita-fm': { label: 'Órbita FM ident, live', toys: `${toggle('data-toy="guest" data-on="Guest leaves" data-off="Add a guest"', '', 'Add a guest')}${toggle('data-toy="night" data-on="Morning show" data-off="Night show"', '', 'Night show')}` },
    'museo-del-ruido': { label: 'Museo del Ruido rings, live', toys: `${toggle('data-sting-mic', 'Stop microphone', 'Use my microphone')}<span class="sting_hint"><span class="tp">Or move your cursor fast over the rings.</span><span class="tt">Or drag a finger fast across the rings.</span> Nothing is recorded or sent.</span>` },
  }[slug];
  return stingFigure(slug, { cls: 'is-post', label: o.label, toys: o.toys, caption: `Running live: the same code that runs the ${o.label.split(',')[0]} case study.` });
}

export const FLAGSHIPS = { 'sonido-norte': sonido, 'la-ultima-cena': cena, 'orbita-fm': orbita, 'museo-del-ruido': ruido };
