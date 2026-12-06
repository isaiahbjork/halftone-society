// 404: a halftone dot game. "404" is printed in dots; the cursor pushes them around and a
// click (or tap, or the Space key) pops them. Pop them all and the page lets you go home.
import { INK } from './art.js';

export function initGame({ reduced }) {
  const cv = document.querySelector('.game_canvas');
  const score = document.querySelector('[data-score]');
  const done = document.querySelector('[data-done]');
  const ctx = cv.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  let dots = [], W = 0, H = 0, popped = 0, total = 0, sparks = [];
  const pointer = { x: -1e4, y: -1e4 };

  function build() {
    W = cv.width = cv.clientWidth * dpr; H = cv.height = cv.clientHeight * dpr;
    const m = document.createElement('canvas'); m.width = 300; m.height = 120;
    const g = m.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.font = '700 118px "Clash Display", Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('404', 150, 64);
    const data = g.getImageData(0, 0, 300, 120).data;
    const scale = Math.min(W / 300, H / 120) * 0.9;
    const ox = (W - 300 * scale) / 2, oy = (H - 120 * scale) / 2;
    const pitch = Math.max(7, scale * 4.2);
    dots = [];
    for (let y = 0; y < 120 * scale; y += pitch) for (let x = 0; x < 300 * scale; x += pitch) {
      const v = data[(Math.floor(y / scale) * 300 + Math.floor(x / scale)) * 4] / 255;
      if (v < 0.5) continue;
      const hx = ox + x + ((Math.round(y / pitch) % 2) * pitch) / 2, hy = oy + y;
      dots.push({ hx, hy, x: hx, y: hy, vx: 0, vy: 0, r: pitch * 0.42, alive: true, c: Math.random() < 0.12 ? INK.tomato : INK.ink });
    }
    total = dots.length; popped = 0; update();
  }
  function update() {
    score.textContent = `${popped} / ${total} dots popped`;
    if (popped >= total * 0.6 && done.hidden) { done.hidden = false; done.querySelector('a').focus({ preventScroll: true }); }
  }
  function pop(x, y, rad) {
    let n = 0;
    for (const d of dots) if (d.alive && Math.hypot(d.x - x, d.y - y) < rad) { d.alive = false; n++; for (let k = 0; k < 3; k++) sparks.push({ x: d.x, y: d.y, vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.9) * 8, life: 1, c: d.c }); }
    popped += n; update();
  }
  function frame() {
    ctx.fillStyle = INK.paper; ctx.fillRect(0, 0, W, H);
    for (const d of dots) {
      if (!d.alive) continue;
      const dx = d.x - pointer.x, dy = d.y - pointer.y, dist = Math.hypot(dx, dy), R = 90 * dpr;
      if (!reduced && dist < R) { const f = (1 - dist / R) * 2.2; d.vx += (dx / (dist || 1)) * f; d.vy += (dy / (dist || 1)) * f; }
      d.vx += (d.hx - d.x) * 0.04; d.vy += (d.hy - d.y) * 0.04; d.vx *= 0.82; d.vy *= 0.82;
      d.x += d.vx; d.y += d.vy;
      ctx.fillStyle = d.c; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
    }
    sparks = sparks.filter((s) => (s.life -= 0.03) > 0);
    for (const s of sparks) { s.x += s.vx; s.y += s.vy; s.vy += 0.4; ctx.fillStyle = s.c; ctx.globalAlpha = s.life; ctx.beginPath(); ctx.arc(s.x, s.y, 3 * dpr * s.life, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
    if (!document.hidden) requestAnimationFrame(frame);
  }
  cv.addEventListener('pointermove', (e) => { const b = cv.getBoundingClientRect(); pointer.x = (e.clientX - b.left) * dpr; pointer.y = (e.clientY - b.top) * dpr; });
  cv.addEventListener('pointerleave', () => { pointer.x = pointer.y = -1e4; });
  cv.addEventListener('pointerdown', (e) => { const b = cv.getBoundingClientRect(); pop((e.clientX - b.left) * dpr, (e.clientY - b.top) * dpr, 46 * dpr); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== ' ' || e.target.closest('a,button,input')) return;
    e.preventDefault();
    const alive = dots.filter((d) => d.alive); if (!alive.length) return;
    const d = alive[Math.floor(Math.random() * alive.length)]; pop(d.x, d.y, 46 * dpr);
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) requestAnimationFrame(frame); });
  document.fonts.ready.then(() => { build(); requestAnimationFrame(frame); });
  // rebuild only on a real size change: the score text reflowing the HUD must never reset the board
  let bw = 0, bh = 0;
  new ResizeObserver(() => { const w = cv.clientWidth, h = cv.clientHeight; if (Math.abs(w - bw) < 2 && Math.abs(h - bh) < 24) return; bw = w; bh = h; build(); }).observe(cv);
}
