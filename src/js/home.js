// Home page interactions. Each block is independent and guarded, the way Webflow
// page-level custom code is written (Page settings > Custom code > Before </body>).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initWorkCanvas } from './work-canvas.js';
import { INK } from './art.js';
import { PROJECTS } from './data.js';
import { initArt, play, stop } from './art-manager.js';
import { finePointer } from './env.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function initHome({ lenis, reduced }) {
  heroSplit(reduced);
  loader(reduced, lenis);
  heroWobble(reduced);
  initWorkCanvas($('.section_work'), { lenis });
  listPreview(reduced);
  services(reduced);
  marquees(reduced, lenis);
  team(reduced);
  form();
}

// ---------- 1. Loader: 000 -> 100 in a dot screen, resolves into the logo, wipes up ----------
function loader(reduced, lenis) {
  const root = document.documentElement;
  const el = $('.loader_component');
  if (!root.classList.contains('is-loading') || !el) return heroIn(reduced);
  try { sessionStorage.setItem('hs-loaded', '1'); } catch {}
  lenis?.stop();
  const cv = $('.loader_canvas', el), ctx = cv.getContext('2d');
  const count = $('[data-count]', el);
  const dpr = 1;
  const w = (cv.width = innerWidth * dpr), h = (cv.height = innerHeight * dpr);
  const pitch = Math.max(14, Math.min(w, h) / 26);
  const cx = w * 0.5, cy = h * 0.44, R = Math.min(w, h) * 0.28;
  const start = performance.now();
  const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const frame = (now) => {
    const t = (now - start) / 1000;
    const prog = Math.min(1, t / 0.8);
    const eased = 1 - Math.pow(1 - prog, 3);
    count.textContent = String(Math.round(eased * 100)).padStart(3, '0');
    const morph = smooth(0.8, 1.15, t);
    ctx.fillStyle = INK.paper; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = INK.ink; ctx.beginPath();
    for (let y = pitch / 2; y < h; y += pitch * 0.866) {
      const row = Math.round(y / (pitch * 0.866));
      for (let x = (row % 2 ? pitch / 2 : 0); x < w + pitch; x += pitch) {
        const d = Math.hypot(x / w, 1 - y / h) / 1.414;
        const a = smooth(d - 0.2, d + 0.05, eased * 1.25) * 0.42;
        const dl = Math.hypot(x - cx, y - cy);
        const b = dl < R ? Math.pow(1 - (x - cx + R) / (2 * R), 0.9) : 0;
        const v = a * (1 - morph) + b * morph;
        if (v < 0.02) continue;
        const r = Math.sqrt(v) * pitch * 0.62;
        ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2);
      }
    }
    ctx.fill();
    if (t < 1.3) requestAnimationFrame(frame);
    else {
      gsap.to(el, { yPercent: -100, duration: 0.8, ease: 'expo.inOut', onComplete: () => { root.classList.remove('is-loading'); el.remove(); lenis?.start(); } });
      heroIn(reduced, 0.25);
    }
  };
  requestAnimationFrame(frame);
}

// ---------- 2. Hero: the headline prints itself ----------
// Every letter is its own box. On load the letters rise in a wave, and a halftone screen runs
// through them in reading order: each letter breaks into dots and thins, then the dots grow back
// into solid ink as the weight swells past bold and settles. After that a softer pass runs through
// every few seconds while the hero is on screen, and on fine pointers the letters swell with the cursor.
// Boxes are measured at the heaviest weight the motion reaches (700), so a swelling letter can never
// run into its neighbour and nothing shifts the layout.
const hero = { chars: [], h1: null, pointer: false };
const W_REST = 600, W_MAX = 700;
// dot radius in screen cells: at 0.56 the 45-degree lattice closes into solid ink; 0.2 is the finest the pass goes,
// still a dotted fill rather than an outline
const R_FULL = 0.56, R_MIN = 0.2;

function heroSplit(reduced) {
  const h1 = $('[data-wobble]');
  if (!h1 || reduced) return;
  hero.h1 = h1;
  const lines = $$('.hero_line', h1);
  h1.setAttribute('aria-label', lines.map((l) => l.textContent.trim()).join(' '));
  lines.forEach((l) => {
    const txt = l.textContent.trim();
    l.textContent = '';
    l.setAttribute('aria-hidden', 'true');
    for (const ch of txt) {
      const s = document.createElement('span');
      s.className = 'hero_char'; s.textContent = ch; l.append(s);
      hero.chars.push({ el: s, w: W_REST, dw: 0, y: 0, s: 1, r: R_FULL, cx: 0, cy: 0 });
    }
  });
  // the reel is letterboxed into the WE line's free slot, so normally nothing overlaps. If some viewport
  // still lets the type run over it, a second copy inside the reel prints those letters in difference ink,
  // so a black letter never disappears into a black frame
  const reel = $('.hero_reel');
  let ghost = null;
  const makeGhost = () => {
    ghost = document.createElement('div');
    ghost.className = 'hero_title heading-style-display hero_ghost';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.innerHTML = h1.innerHTML;
    reel.appendChild(ghost);
    $$('.hero_char', ghost).forEach((g, i) => { hero.chars[i].g = g; });
    h1.parentNode.classList.add('has-ghost');
  };
  const measure = () => {
    hero.chars.forEach((c) => { c.el.style.width = ''; c.el.style.setProperty('--w', W_MAX); });
    const widths = hero.chars.map((c) => c.el.getBoundingClientRect().width);
    hero.chars.forEach((c, i) => { c.el.style.width = widths[i].toFixed(2) + 'px'; c.el._c = {}; paint(c); });
    const sy = window.scrollY;
    hero.chars.forEach((c) => { const r = c.el.getBoundingClientRect(); c.cx = r.left + r.width / 2; c.cy = r.top + sy + r.height / 2; });
    if (reel) {
      const hr = h1.getBoundingClientRect(), rr = reel.getBoundingClientRect();
      // letter boxes, not the h1's box: the letterboxed reel sits in the WE line's free slot on wide screens
      const overlaps = hero.chars.some((c) => { const r = c.el.getBoundingClientRect(); return rr.left < r.right && rr.right > r.left && rr.top < r.bottom && rr.bottom > r.top; });
      if (overlaps && !ghost) makeGhost();
      if (ghost) {
        ghost.hidden = !overlaps;
        hero.chars.forEach((c) => { c.g.style.width = c.el.style.width; paint(c); });
        Object.assign(ghost.style, { left: (hr.left - rr.left).toFixed(2) + 'px', top: (hr.top - rr.top).toFixed(2) + 'px', width: hr.width.toFixed(2) + 'px' });
      }
    }
  };
  document.fonts.ready.then(measure);
  const ro = new ResizeObserver(() => measure()); ro.observe(h1); if (reel) ro.observe(reel);
}

// writes only what changed, so letters the wave isn't touching cost nothing per frame
function paintEl(el, c) {
  const st = el.style, k = el._c || (el._c = {});
  const w = Math.max(200, Math.min(W_MAX, c.w + c.dw)).toFixed(0);
  const t = c.y ? `translate3d(0, ${c.y.toFixed(1)}%, 0)` : '';
  const scr = c.s < 1;
  if (k.w !== w) st.setProperty('--w', (k.w = w));
  if (k.t !== t) st.transform = (k.t = t);
  if (scr) {
    const sv = c.s.toFixed(2), rv = c.r.toFixed(3);
    if (k.s !== sv) st.setProperty('--s', (k.s = sv));
    if (k.r !== rv) st.setProperty('--r', (k.r = rv));
  }
  if (k.scr !== scr) el.classList.toggle('is-screen', (k.scr = scr));
}
function paint(c) { paintEl(c.el, c); if (c.g) paintEl(c.g, c); }
const paintAll = () => hero.chars.forEach(paint);

// one pass of the screen through the letters; strength 1 = the load pass, 0.45 = the idle pass
function heroPass(strength = 1, delay = 0, list = hero.chars) {
  const tl = gsap.timeline({ delay, onUpdate: paintAll });
  const gap = strength === 1 ? 0.075 : 0.05;
  const rMin = R_FULL - (R_FULL - R_MIN) * strength;
  list.forEach((c, i) => {
    const t = i * gap;
    tl.set(c, { s: 0, r: R_FULL }, t)
      .to(c, { r: rMin, duration: 0.42, ease: 'power2.in' }, t)
      .to(c, { r: R_FULL, duration: 0.6, ease: 'power2.out' }, t + 0.42)
      .set(c, { s: 1 }, t + 1.02)
      .to(c, { dw: -160 * strength, duration: 0.42, ease: 'power2.in' }, t)
      .to(c, { dw: (W_MAX - W_REST) * Math.min(1, strength * 1.4), duration: 0.5, ease: 'power3.out' }, t + 0.42)
      .to(c, { dw: 0, duration: 0.9, ease: 'power3.inOut' }, t + 0.92);
  });
  return tl;
}

function heroIn(reduced, delay = 0) {
  if (reduced) return;
  gsap.from('.hero_reel', { clipPath: 'inset(8% 6% 8% 6% round 22px)', duration: 1.4, ease: 'expo.out', delay, clearProps: 'clipPath' });
  if (!hero.chars.length) { gsap.from('.hero_line', { yPercent: 35, duration: 1.1, ease: 'expo.out', stagger: 0.07, delay }); return; }
  hero.h1.parentNode.classList.add('is-printing');
  hero.chars.forEach((c) => { c.y = 70; });
  paintAll();
  gsap.to(hero.chars, { y: 0, duration: 1.5, ease: 'expo.out', stagger: 0.045, delay, onUpdate: paintAll });
  heroPass(1, delay + 0.1).eventCallback('onComplete', () => { paintAll(); hero.h1.parentNode.classList.remove('is-printing'); heroIdle(); });
  // on screens where MOVE starts below the fold, it gets its own full pass when it scrolls in
  const last = hero.h1.querySelector('.hero_line.is-4');
  const moveChars = hero.chars.filter((c) => last.contains(c.el));
  if (last.getBoundingClientRect().bottom > innerHeight) {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      if (hero.busy) return; // idle pass running; try again on the next crossing
      io.disconnect();
      hero.busy = true;
      hero.h1.parentNode.classList.add('is-printing');
      heroPass(1, 0, moveChars).eventCallback('onComplete', () => { paintAll(); hero.h1.parentNode.classList.remove('is-printing'); hero.busy = false; });
    }, { threshold: 0.7 });
    setTimeout(() => io.observe(last), (delay + 2.6) * 1000);
  }
}

// a softer pass every 8 s while the headline is on screen, the tab is visible and the cursor is elsewhere
function heroIdle() {
  let visible = true, busy = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero.h1);
  setInterval(() => {
    if (!visible || busy || hero.busy || document.hidden || hero.pointer) return;
    busy = true; hero.busy = true;
    hero.h1.parentNode.classList.add('is-printing');
    heroPass(0.45).eventCallback('onComplete', () => { paintAll(); hero.h1.parentNode.classList.remove('is-printing'); busy = false; hero.busy = false; });
  }, 8000);
}

function heroWobble(reduced) {
  if (!hero.chars.length || reduced || !finePointer()) return;
  const p = { x: -9999, y: -9999, active: false };
  let raf = 0;
  const R = () => innerWidth * 0.16;
  const tick = () => {
    let moving = false;
    const rr = R();
    for (const c of hero.chars) {
      let target = W_REST;
      if (p.active) {
        const d = Math.hypot(p.x - c.cx, p.y - c.cy);
        const k = Math.exp(-(d * d) / (rr * rr));
        target = 480 + (W_MAX - 480) * k;
      }
      c.w += (target - c.w) * 0.14;
      if (Math.abs(target - c.w) > 0.5) moving = true;
      paint(c);
    }
    raf = moving ? requestAnimationFrame(tick) : 0;
  };
  const sec = $('.section_hero');
  sec.addEventListener('pointermove', (e) => { p.x = e.clientX; p.y = e.pageY; p.active = true; hero.pointer = true; if (!raf) raf = requestAnimationFrame(tick); });
  sec.addEventListener('pointerleave', () => { p.active = false; hero.pointer = false; if (!raf) raf = requestAnimationFrame(tick); });
}

// ---------- List view: a floating print of the project follows the cursor down the rows ----------
function listPreview(reduced) {
  const table = $('.work-table');
  if (!table || reduced || !finePointer()) return;
  const box = document.createElement('div');
  box.className = 'list-preview'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = PROJECTS.map((p, i) => `<canvas data-art="${p.slug}" data-variant="${(i + 1) % 3}"></canvas>`).join('');
  document.body.append(box);
  initArt(box);
  const cvs = Object.fromEntries([...box.children].map((c) => [c.dataset.art, c]));
  let cur = null, raf = 0;
  const pos = { x: 0, y: 0 }, at = { x: 0, y: 0 };
  const loop = () => {
    at.x += (pos.x - at.x) * 0.18; at.y += (pos.y - at.y) * 0.18;
    box.style.transform = `translate3d(${(at.x + 28).toFixed(1)}px, ${(at.y - 110).toFixed(1)}px, 0) rotate(${((pos.x - at.x) * 0.04).toFixed(2)}deg)`;
    raf = box.classList.contains('is-on') || Math.abs(pos.x - at.x) > 0.5 ? requestAnimationFrame(loop) : 0;
  };
  table.addEventListener('pointermove', (e) => { pos.x = e.clientX; pos.y = e.clientY; if (!raf) raf = requestAnimationFrame(loop); });
  table.querySelectorAll('tbody tr').forEach((tr) => {
    const slug = tr.querySelector('a').getAttribute('href').split('/').filter(Boolean).pop();
    tr.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (!box.classList.contains('is-on')) { at.x = pos.x = e.clientX; at.y = pos.y = e.clientY; }
      if (cur && cur !== cvs[slug]) { cur.classList.remove('is-active'); stop(cur); }
      cur = cvs[slug]; cur.classList.add('is-active'); play(cur);
      box.classList.add('is-on'); if (!raf) raf = requestAnimationFrame(loop);
    });
  });
  table.addEventListener('pointerleave', () => { box.classList.remove('is-on'); if (cur) stop(cur); });
  addEventListener('scroll', () => { if (!table.matches(':hover')) box.classList.remove('is-on'); }, { passive: true });
}

// ---------- 4. Services accordion ----------
function services(reduced) {
  $$('[data-service]').forEach((row) => {
    const btn = $('button', row), panel = $('.service-row_panel', row);
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      row.classList.toggle('is-open', open);
      if (open) {
        panel.hidden = false;
        if (!reduced) gsap.fromTo(panel, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: 0.55, ease: 'expo.out', clearProps: 'height' });
      } else if (!reduced) {
        gsap.to(panel, { height: 0, opacity: 0, duration: 0.4, ease: 'power3.inOut', onComplete: () => { panel.hidden = true; gsap.set(panel, { clearProps: 'all' }); ScrollTrigger.refresh(); } });
        return;
      } else panel.hidden = true;
      ScrollTrigger.refresh();
    });
  });
}

// ---------- 5. Client marquee: opposite directions, speed follows scroll velocity ----------
function marquees(reduced, lenis) {
  const rows = $$('[data-marquee]');
  if (reduced || !rows.length) { rows.forEach((r) => r.classList.add('is-static')); return; }
  const state = rows.map((r, i) => ({ r, tracks: $$('.marquee_track', r), x: 0, dir: i % 2 ? 1 : -1, w: 0, on: false }));
  const measure = () => state.forEach((s) => (s.w = s.tracks[0].offsetWidth));
  measure(); new ResizeObserver(measure).observe(rows[0]);
  const io = new IntersectionObserver((es) => es.forEach((e) => { const s = state.find((x) => x.r === e.target); s.on = e.isIntersecting; }));
  rows.forEach((r) => io.observe(r));
  let boost = 0;
  gsap.ticker.add((_, dt) => {
    const v = lenis ? lenis.velocity : 0;
    boost += (Math.min(40, Math.abs(v)) - boost) * 0.1;
    const sign = v < -0.5 ? -1 : 1;
    for (const s of state) {
      if (!s.on || !s.w) continue;
      s.x += s.dir * sign * (0.05 + boost * 0.03) * dt;
      s.x = ((s.x % s.w) - s.w) % s.w;
      const tr = `translate3d(${s.x.toFixed(2)}px,0,0)`;
      s.tracks[0].style.transform = tr; s.tracks[1].style.transform = tr;
    }
  });
}

// ---------- 6. Team: halftone -> colour reveal through a moving circular mask ----------
function team(reduced) {
  $$('[data-reveal]').forEach((ph) => {
    const set = (r) => (reduced ? ph.style.setProperty('--r', r + '%') : gsap.to(ph, { '--r': r + '%', duration: r ? 0.7 : 0.5, ease: 'power3.out', overwrite: true }));
    const at = (e) => {
      const b = ph.getBoundingClientRect();
      ph.style.setProperty('--mx', ((e.clientX - b.left) / b.width) * 100 + '%');
      ph.style.setProperty('--my', ((e.clientY - b.top) / b.height) * 100 + '%');
    };
    ph.addEventListener('pointermove', at);
    ph.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { at(e); set(38); } });
    ph.addEventListener('pointerleave', () => set(0));
    // the page scrolling under a still cursor fires no pointerleave: close any portrait the cursor is no longer over
    if (finePointer()) addEventListener('scroll', () => { if (!ph.matches(':hover') && parseFloat(ph.style.getPropertyValue('--r')) > 0) set(0); }, { passive: true });
    if (!finePointer()) {
      // touch: the same circle sweeps down the portrait as the card crosses the screen
      ph.style.setProperty('--mx', '50%');
      if (reduced) { ph.style.setProperty('--r', '150%'); return; }
      ph.style.setProperty('--r', '42%');
      ScrollTrigger.create({ trigger: ph, start: 'top 85%', end: 'bottom 15%', onUpdate: (st) => ph.style.setProperty('--my', (-45 + st.progress * 190).toFixed(1) + '%') });
      ph.style.setProperty('--my', '-45%');
    }
  });
}

// ---------- 8. Contact form (validates; posting is wired at handoff) ----------
function form() {
  const f = $('[data-form]');
  if (!f) return;
  const status = $('.form_status', f);
  const check = (input, ok) => {
    const err = $('#' + input.id + '-err');
    input.setAttribute('aria-invalid', String(!ok));
    if (err) { err.hidden = ok; ok ? input.removeAttribute('aria-describedby') : input.setAttribute('aria-describedby', err.id); }
    return ok;
  };
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = f.elements.name, email = f.elements.email;
    const a = check(name, name.value.trim().length > 1);
    const b = check(email, /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.value.trim()));
    if (!a || !b) {
      (a ? email : name).focus();
      status.textContent = !a && !b ? 'Two fields need a look before this can go.' : !a ? 'Your name needs a look before this can go.' : 'The email address needs a look before this can go.';
      return;
    }
    // no form backend on this build: the brief opens in the visitor's mail app, filled in and addressed to us
    const budget = f.elements.budget?.value || 'not given';
    const body = `Name: ${name.value.trim()}\nEmail: ${email.value.trim()}\nBudget: ${budget}\n\n${f.elements.message?.value.trim() || ''}`;
    location.href = `mailto:hola@halftonesociety.mx?subject=${encodeURIComponent('New brief from ' + name.value.trim())}&body=${encodeURIComponent(body)}`;
    const done = $('[data-form-done]');
    status.textContent = '';
    $('[data-done-name]', done).textContent = ', ' + name.value.trim().split(' ')[0];
    f.hidden = true; done.hidden = false; done.focus({ preventScroll: true });
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) gsap.from(done.children, { y: 24, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.06 });
  });
  $('[data-form-again]')?.addEventListener('click', () => {
    f.reset(); $('[data-form-done]').hidden = true; f.hidden = false; f.elements.name.focus();
  });
}
