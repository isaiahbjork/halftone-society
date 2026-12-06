// Finds every <canvas data-art> on the page, sizes it, draws a still frame when it nears the
// viewport (in idle time, so it never blocks input), and plays the loop on demand.
import { drawArt, specFor, FIELDS, loadField, palette } from './art.js';
import { PROJECTS, JOURNAL } from './data.js';
import { prefersReduced } from './env.js';

const DPR = () => Math.min(window.devicePixelRatio || 1, 1.5);
const items = new Map(); // canvas -> state
const queue = [];
let idleScheduled = false;
let fontsReady = false;

function specOf(c) {
  if (c.dataset.art) {
    const i = PROJECTS.findIndex((p) => p.slug === c.dataset.art);
    const p = PROJECTS[Math.max(i, 0)];
    const s = specFor(p, i);
    if (c.dataset.variant) s.variant = +c.dataset.variant;
    if (c.dataset.layer) s.layer = c.dataset.layer;
    if (c.dataset.motif) { s.motif = c.dataset.motif; s.photo = false; if (c.dataset.motif === 'type') s.word = c.dataset.word || s.word || 'HS'; }
    if (c.width < 700) s.density = 26;
    return s;
  }
  const j = JOURNAL.find((x) => x.slug === c.dataset.artJournal) || JOURNAL[0];
  return { motif: j.motif, accent: j.accent, variant: j.accent === 'lime' ? 0 : 1, seed: j.slug, word: j.word };
}

function size(st) {
  const c = st.c;
  const r = c.getBoundingClientRect();
  const w = Math.max(2, Math.round((c.clientWidth || r.width) * DPR()));
  const h = Math.max(2, Math.round((c.clientHeight || r.height) * DPR()));
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; st.spec = specOf(c); st.drawn = false; }
}

function draw(st, t) {
  const sp = st.spec;
  if (sp && sp.photo && sp.layer !== 'mark' && !FIELDS.has(sp.seed)) {
    // the photo field arrives in a few KB; paint the ground now, the print when it lands
    if (!st.ctx) st.ctx = st.c.getContext('2d', { alpha: false });
    st.ctx.fillStyle = palette(sp.accent, sp.variant || 0).bg; st.ctx.fillRect(0, 0, st.c.width, st.c.height);
    if (!st.waiting) { st.waiting = true; loadField(sp.seed, import.meta.env.BASE_URL).then(() => { st.waiting = false; draw(st, st.time); }); }
    return;
  }
  if (!st.ctx) st.ctx = st.c.getContext('2d', { alpha: false });
  drawArt(st.ctx, st.c.width, st.c.height, st.spec, t);
  st.drawn = true;
}

function pump(deadline) {
  idleScheduled = false;
  let n = 0;
  while (queue.length && (n++ < 2 || !deadline || deadline.timeRemaining() > 4)) {
    const st = queue.shift();
    size(st);
    if (!st.drawn) draw(st, st.t0);
  }
  if (queue.length) schedule();
}
function schedule() {
  if (idleScheduled || !fontsReady) return;
  idleScheduled = true;
  if ('requestIdleCallback' in window) window.requestIdleCallback(pump, { timeout: 600 });
  else setTimeout(() => pump(), 16);
}
export function enqueue(c) {
  const st = items.get(c);
  if (!st || st.queued) return;
  st.queued = true;
  queue.push(st);
  schedule();
}

// ---- playback (one RAF for everything that is playing) ----
const playing = new Set();
let raf = 0, last = 0;
function tick(now) {
  raf = 0;
  if (document.hidden) return;
  if (now - last > 31) { // ~30 fps is plenty for halftone and halves the cost
    last = now;
    for (const st of playing) {
      if (!st.ctx || !st.c.width) size(st);
      st.time += 1 / 30;
      draw(st, st.time);
    }
  }
  if (playing.size) raf = requestAnimationFrame(tick);
}
export function play(c) {
  const st = items.get(c);
  if (!st || prefersReduced()) return;
  size(st);
  playing.add(st);
  if (!raf) raf = requestAnimationFrame(tick);
}
export function stop(c) {
  const st = items.get(c);
  if (st) playing.delete(st);
}
export function redraw(c) {
  const st = items.get(c);
  if (st) { st.drawn = false; size(st); draw(st, st.time); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && playing.size && !raf) raf = requestAnimationFrame(tick); });

// back/forward cache: canvases can come back blank, so repaint everything (visible ones first)
addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  const vis = [], rest = [];
  for (const st of items.values()) {
    if (!st.ctx) continue;
    st.drawn = false; st.queued = false;
    const r = st.c.getBoundingClientRect();
    (r.bottom > 0 && r.top < innerHeight ? vis : rest).push(st);
  }
  vis.forEach((st) => { size(st); draw(st, st.time); });
  rest.forEach((st) => enqueue(st.c));
});

export function initArt(root = document) {
  const canvases = root.querySelectorAll('canvas[data-art], canvas[data-art-journal]');
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const st = items.get(e.target);
      if (e.isIntersecting) {
        enqueue(e.target);
        if (st.live) play(e.target);
      } else if (st.live) stop(e.target);
    }
  }, { rootMargin: '400px 0px' });
  const ro = new ResizeObserver((entries) => {
    for (const e of entries) {
      const st = items.get(e.target);
      if (st && st.drawn) { size(st); if (!st.drawn) draw(st, st.time); }
    }
  });
  canvases.forEach((c) => {
    const t0 = c.dataset.t ? +c.dataset.t : 0.9;
    items.set(c, { c, ctx: null, spec: null, drawn: false, queued: false, live: c.hasAttribute('data-live'), t0, time: t0 });
    io.observe(c);
    ro.observe(c);
  });
  // the type motif samples Clash Display, so wait for it before the first paint
  document.fonts.ready.then(() => { fontsReady = true; schedule(); });
  return canvases;
}
