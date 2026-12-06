// Halftone cursor: a hex cluster of 19 dots. Rings switch on as the cursor grows over links;
// over projects and video it becomes a lime disc that reads PLAY, over the canvas DRAG.
const RINGS = [[0, 0]];
for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; RINGS.push([Math.cos(a) * 6.2, Math.sin(a) * 6.2]); }
for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2 + Math.PI / 12; RINGS.push([Math.cos(a) * 12, Math.sin(a) * 12]); }
const STATES = {
  idle: [3.4, 1.5, 0],
  link: [4.2, 3.4, 1.9],
  play: [6, 5.6, 5],
  drag: [5, 4.4, 3.4],
};
const LABELS = { play: 'PLAY', drag: 'DRAG' };

export function initCursor() {
  const el = document.querySelector('.cursor');
  if (!el) return;
  const svg = el.querySelector('.cursor_dots');
  const label = el.querySelector('.cursor_label');
  svg.innerHTML = RINGS.map(([x, y]) => `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="0"/>`).join('');
  const dots = [...svg.children];
  document.documentElement.classList.add('has-cursor');

  let state = '';
  const set = (s, dark) => {
    el.classList.toggle('is-dark', !!dark);
    if (s === state) return;
    state = s;
    const r = STATES[s];
    dots.forEach((d, i) => d.setAttribute('r', i === 0 ? r[0] : i < 7 ? r[1] : r[2]));
    el.className = 'cursor is-' + s + (LABELS[s] ? ' is-label' : '') + (dark ? ' is-dark' : '') + (el._lime ? ' is-on-lime' : '');
    label.textContent = LABELS[s] || '';
    svg.style.transform = s === 'play' ? 'scale(2.1)' : s === 'drag' ? 'scale(1.6)' : 'scale(1)';
  };
  svg.style.transition = 'transform .35s cubic-bezier(.16,1,.3,1)';
  set('idle');

  const pos = { x: -100, y: -100 }, cur = { x: -100, y: -100 };
  let raf = 0, visible = false;
  const loop = () => {
    cur.x += (pos.x - cur.x) * 0.28; cur.y += (pos.y - cur.y) * 0.28;
    el.style.transform = `translate3d(${cur.x.toFixed(1)}px, ${cur.y.toFixed(1)}px, 0)`;
    raf = Math.abs(pos.x - cur.x) + Math.abs(pos.y - cur.y) > 0.1 ? requestAnimationFrame(loop) : 0;
  };
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    pos.x = e.clientX; pos.y = e.clientY;
    if (!visible) { visible = true; el.style.opacity = '1'; cur.x = pos.x; cur.y = pos.y; }
    if (!raf) raf = requestAnimationFrame(loop);
    const t = e.target.closest ? e.target.closest('[data-cursor]') : null;
    const dark = !!(e.target.closest && e.target.closest('.section_contact, .footer_component, .nav_menu.is-open, .service-row.is-ink.is-open, .is-dark-zone, .section_reel, .section_cinema, .section_case-hero.is-ink, .section_flag-context, .orbita_monitor, .section_library'));
    let s = t ? t.dataset.cursor : 'idle';
    // a lime disc disappears on lime: over lime tiles and floods it turns ink with a lime label
    const lime = !!(e.target.closest && e.target.closest('.is-lime'));
    if (lime !== !!el._lime) { el._lime = lime; el.classList.toggle('is-on-lime', lime); }
    if (s === 'drag' && document.querySelector('.work_canvas.is-dragging')) s = 'drag';
    set(s === 'play' || s === 'drag' || s === 'link' ? s : 'idle', dark);
  }, { passive: true });
  document.addEventListener('pointerleave', () => { visible = false; el.style.opacity = '0'; });
  window.addEventListener('blur', () => { visible = false; el.style.opacity = '0'; });
}
