// Infinite draggable work canvas.
// 24 tiles sit on a 6 x 4 plane that wraps in both directions. Pointer drag with momentum,
// horizontal wheel/trackpad, arrow keys, a slow idle drift, and Tab focus that pans the
// focused tile into view. A List view swaps the canvas for an accessible table.
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { play, stop, enqueue } from './art-manager.js';
import { prefersReduced } from './env.js';
import { rng } from './art.js';

gsap.registerPlugin(Flip);

const COLS = 6, ROWS = 4;
const wrap = (v, m) => ((v % m) + m) % m;

export function initWorkCanvas(section, { lenis } = {}) {
  const viewport = section.querySelector('[data-canvas]');
  const plane = section.querySelector('[data-plane]');
  const list = section.querySelector('[data-list]');
  const tiles = [...plane.querySelectorAll('.work-tile')];
  if (!viewport || !tiles.length) return;

  const off = { x: 0, y: 0 };
  const vel = { x: 0, y: 0 };
  let cellW = 0, cellH = 0, W = 0, H = 0, vw = 0, vh = 0;
  let geo = [];
  let inView = false, lastInput = 0, running = false;

  function layout() {
    vw = viewport.clientWidth; vh = viewport.clientHeight;
    const base = Math.max(150, Math.min(vw * 0.2, 420));
    cellW = base * 1.42; cellH = base * 1.25 + base * 0.42;
    W = cellW * COLS; H = cellH * ROWS;
    const r = rng('halftone-plane');
    geo = tiles.map((t, i) => {
      const shape = t.dataset.shape;
      const w = shape === 'landscape' ? base * 1.32 : shape === 'square' ? base * 1.02 : base * 0.94;
      const col = i % COLS, row = Math.floor(i / COLS);
      const x = col * cellW + r() * (cellW - w) * 0.85;
      const y = row * cellH + (col % 2 ? cellH * 0.38 : 0) + r() * cellH * 0.14;
      t.style.setProperty('--w', w.toFixed(1) + 'px');
      return { x, y, w, h: 0 };
    });
    tiles.forEach((t, i) => { geo[i].h = t.offsetHeight; });
    render();
  }

  function render() {
    for (let i = 0; i < tiles.length; i++) {
      const g = geo[i];
      const x = wrap(g.x + off.x, W) - cellW;
      const y = wrap(g.y + off.y, H) - cellH * 0.7;
      g.sx = x; g.sy = y;
      tiles[i].style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }
  }

  // ---------- loop ----------
  let lastT = 0;
  function loop(t) {
    const dt = Math.min(64, t - (lastT || t)) / 16.667;
    lastT = t;
    if (!dragging) {
      const idle = performance.now() - lastInput > 2200 && inView && !prefersReduced() && !hovering;
      const friction = Math.pow(0.93, dt);
      vel.x *= friction; vel.y *= friction;
      if (idle) { vel.x += (-0.32 - vel.x) * 0.02 * dt; vel.y += (-0.12 - vel.y) * 0.02 * dt; }
      off.x += vel.x * dt; off.y += vel.y * dt;
    }
    render();
    if (inView && !document.hidden && (dragging || Math.abs(vel.x) + Math.abs(vel.y) > 0.01 || !prefersReduced())) requestAnimationFrame(loop);
    else { running = false; lastT = 0; }
  }
  function kick() { if (!running && inView) { running = true; requestAnimationFrame(loop); } }

  // ---------- pointer drag ----------
  let dragging = false, pending = null, moved = 0, hovering = false;
  let suppressClick = false;
  viewport.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    pending = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
    moved = 0; vel.x = vel.y = 0; lastInput = performance.now();
  });
  viewport.addEventListener('pointermove', (e) => {
    if (!pending || e.pointerId !== pending.id) return;
    const dx = e.clientX - pending.x, dy = e.clientY - pending.y;
    const now = performance.now(), dtm = Math.max(1, now - pending.t);
    moved += Math.abs(dx) + Math.abs(dy);
    if (!dragging && moved > 6) {
      dragging = true;
      viewport.classList.add('is-dragging');
      try { viewport.setPointerCapture(e.pointerId); } catch {}
      hovering = false; tiles.forEach((t) => stop(t.querySelector('canvas')));
    }
    if (dragging) {
      const coarseY = e.pointerType === 'touch' ? 0 : 1; // touch scrolls the page vertically
      off.x += dx; off.y += dy * coarseY;
      vel.x = vel.x * 0.6 + (dx / dtm) * 16.667 * 0.4;
      vel.y = (vel.y * 0.6 + (dy / dtm) * 16.667 * 0.4) * coarseY;
      lastInput = now; kick();
    }
    pending.x = e.clientX; pending.y = e.clientY; pending.t = now;
  });
  const end = (e) => {
    if (!pending || (e && e.pointerId !== pending.id)) return;
    if (dragging) { suppressClick = true; setTimeout(() => (suppressClick = false), 0); }
    dragging = false; pending = null;
    viewport.classList.remove('is-dragging');
    vel.x = Math.max(-60, Math.min(60, vel.x)); vel.y = Math.max(-60, Math.min(60, vel.y));
    lastInput = performance.now(); kick();
  };
  viewport.addEventListener('pointerup', end);
  viewport.addEventListener('pointercancel', end);
  viewport.addEventListener('dragstart', (e) => e.preventDefault());
  viewport.addEventListener('click', (e) => { if (suppressClick) { e.preventDefault(); e.stopPropagation(); } }, true);

  // horizontal trackpad / shift+wheel pans; vertical wheel is left to the page
  viewport.addEventListener('wheel', (e) => {
    const dx = e.shiftKey ? e.deltaY : e.deltaX;
    if (Math.abs(dx) > Math.abs(e.deltaY) * 0.8 || e.shiftKey) {
      e.preventDefault(); e.stopPropagation();
      off.x -= dx; lastInput = performance.now(); kick();
    }
  }, { passive: false });

  // page scroll nudges the plane, so the canvas feels deeper than the page
  let lastScroll = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY, d = y - lastScroll; lastScroll = y;
    if (inView && !prefersReduced()) { off.y -= d * 0.35; kick(); }
  };
  if (lenis) lenis.on('scroll', onScroll); else window.addEventListener('scroll', onScroll, { passive: true });

  // focus inside an overflow:hidden box scrolls it natively; keep it at 0 and pan the plane instead
  viewport.addEventListener('scroll', () => { viewport.scrollTop = 0; viewport.scrollLeft = 0; });

  // ---------- keyboard ----------
  const pan = (dx, dy) => {
    lastInput = performance.now();
    const o = { x: 0, y: 0 }; let px = 0, py = 0;
    gsap.to(o, { x: dx, y: dy, duration: prefersReduced() ? 0 : 0.6, ease: 'power3.out', onUpdate: () => { off.x += o.x - px; off.y += o.y - py; px = o.x; py = o.y; render(); } });
  };
  viewport.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 480 : 200;
    const k = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (k && e.target === viewport) { e.preventDefault(); pan(...k); }
  });
  tiles.forEach((t, i) => {
    t.addEventListener('focus', () => {
      const g = geo[i];
      const cx = g.sx + g.w / 2, cy = g.sy + g.h / 2;
      if (cx < g.w * 0.6 || cx > vw - g.w * 0.6 || cy < g.h * 0.6 || cy > vh - g.h * 0.6) pan(vw / 2 - cx, vh / 2 - cy);
      vel.x = vel.y = 0; lastInput = performance.now() + 4000;
    });
    // hover plays the tile's loop
    const c = t.querySelector('canvas');
    t.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !dragging) { hovering = true; play(c); } });
    t.addEventListener('pointerleave', () => { hovering = false; stop(c); });
    t.addEventListener('focus', () => play(c));
    t.addEventListener('blur', () => stop(c));
    t.addEventListener('click', (e) => flipTo(e, t));
  });

  // ---------- Flip into the case study ----------
  function flipTo(e, tile) {
    if (e.defaultPrevented || prefersReduced() || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const href = tile.href;
    const art = tile.querySelector('.work-tile_art');
    const state = Flip.getState(art);
    const layer = document.createElement('div');
    layer.className = 'flip-layer';
    document.body.append(layer);
    layer.append(art);
    const navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) * 16 || 72;
    const heroH = Math.min(720, Math.max(320, window.innerHeight * 0.62));
    Object.assign(art.style, { left: '0px', top: navH + 'px', width: '100vw', height: heroH + 'px', aspectRatio: 'auto', borderRadius: '0px' });
    Flip.from(state, { duration: 0.75, ease: 'expo.inOut', absolute: true, onComplete: () => { window.location.href = href; } });
    restore = () => { tile.prepend(art); art.removeAttribute('style'); layer.remove(); };
  }
  let restore = null;
  window.addEventListener('pageshow', (e) => { if (e.persisted && restore) { restore(); restore = null; } });

  // ---------- view toggle ----------
  const buttons = section.querySelectorAll('[data-view]');
  buttons.forEach((b) => b.addEventListener('click', () => {
    const v = b.dataset.view;
    buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const isList = v === 'list';
    viewport.hidden = isList; list.hidden = !isList;
    const hint = section.querySelector('.work_hint'); if (hint) hint.hidden = isList;
    if (!isList) { layout(); kick(); }
  }));

  // ---------- lifecycle ----------
  const io = new IntersectionObserver(([en]) => {
    inView = en.isIntersecting;
    if (inView) { tiles.forEach((t) => enqueue(t.querySelector('canvas'))); kick(); }
  }, { rootMargin: '200px 0px' });
  io.observe(viewport);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  new ResizeObserver(() => layout()).observe(viewport);
  layout();
}
