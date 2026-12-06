// Work index: CMS-style filter with a GSAP Flip re-layout (the "GSAP Flip Layout" pattern).
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { play, stop } from './art-manager.js';
gsap.registerPlugin(Flip);

export function initWorkPage({ reduced }) {
  const grid = document.querySelector('[data-grid]');
  const chips = [...document.querySelectorAll('[data-filter]')];
  const count = document.querySelector('[data-count-live]');
  const items = [...grid.children];
  const apply = (f, animate = true) => {
    const state = Flip.getState(items);
    const h0 = grid.offsetHeight;
    let n = 0;
    items.forEach((it) => { const on = f === 'all' || it.dataset.type === f; it.hidden = !on; if (on) n++; });
    // Flip takes the tiles out of flow while they move; hold the grid's height so the footer never jumps up
    const h1 = grid.offsetHeight;
    if (animate && !reduced) { grid.style.height = h0 + 'px'; gsap.to(grid, { height: h1, duration: 0.6, ease: 'power3.inOut', clearProps: 'height' }); }
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.filter === f)));
    count.textContent = `Showing ${n} of ${items.length} projects${f === 'all' ? '' : `, ${f.toLowerCase()}`}`;
    if (animate && !reduced) Flip.from(state, { duration: 0.6, ease: 'power3.inOut', absolute: true, nested: true, onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.5 }), onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.94, duration: 0.3 }) });
    const url = new URL(location.href); f === 'all' ? url.searchParams.delete('type') : url.searchParams.set('type', f); history.replaceState(null, '', url);
  };
  chips.forEach((c) => c.addEventListener('click', () => apply(c.dataset.filter)));
  const q = new URLSearchParams(location.search).get('type');
  if (q && chips.some((c) => c.dataset.filter === q)) apply(q, false);
  grid.querySelectorAll('.work-card').forEach((a) => {
    const c = a.querySelector('canvas');
    a.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && play(c));
    a.addEventListener('pointerleave', () => stop(c));
    a.addEventListener('focus', () => play(c));
    a.addEventListener('blur', () => stop(c));
  });
}
