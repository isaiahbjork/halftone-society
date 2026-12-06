// Halftone Society: site entry. In Webflow this file is the site-wide custom code
// (Site settings > Custom code > Footer), loaded once, with each block guarded by a selector.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { prefersReduced, finePointer } from './env.js';
import { initArt } from './art-manager.js';
import { initCursor } from './cursor.js';
import { dotWipe } from './stings/engine.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = prefersReduced();

// ---------- smooth scroll (off for reduced motion) ----------
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.1, anchors: { offset: 0 } });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
document.addEventListener('visibilitychange', () => (document.hidden ? gsap.ticker.sleep() : gsap.ticker.wake()));

// ---------- nav ----------
(function nav() {
  const header = $('[data-nav]');
  if (!header) return;
  let last = 0;
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 10);
    header.classList.toggle('is-hidden', y > 300 && y > last && !header.contains(document.activeElement));
    last = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  const btn = $('.nav_toggle', header), menu = $('#nav-menu');
  const close = () => { btn.setAttribute('aria-expanded', 'false'); menu.classList.remove('is-open'); $('.nav_toggle-label', btn).textContent = 'Menu'; lenis?.start(); };
  btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    if (!open) return close();
    btn.setAttribute('aria-expanded', 'true'); menu.classList.add('is-open'); $('.nav_toggle-label', btn).textContent = 'Close'; lenis?.stop();
    $('a', menu).focus();
  });
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('is-open')) { close(); btn.focus(); } });
  // current page
  const here = location.pathname.replace(/index\.html$/, '');
  $$('.nav_link', header).forEach((a) => { const p = new URL(a.href).pathname; if (!a.hash && p !== import.meta.env.BASE_URL && here.startsWith(p)) a.setAttribute('aria-current', 'page'); });
})();

// ---------- page transitions: an ink dot wipe covers the page on the way out and clears on the way in ----------
(function pageWipe() {
  if (reduced) return;
  const cv = document.createElement('canvas');
  cv.className = 'page-wipe'; cv.setAttribute('aria-hidden', 'true');
  document.body.append(cv);
  const ctx = cv.getContext('2d');
  const run = (from, to, dur, done) => {
    cv.width = innerWidth; cv.height = innerHeight; cv.classList.add('is-on');
    const t0 = performance.now();
    const f = (now) => {
      const k = Math.min(1, (now - t0) / (dur * 1000)), p = from + (to - from) * k;
      ctx.clearRect(0, 0, cv.width, cv.height);
      if (p >= 1 && p <= 1.001) { ctx.fillStyle = '#111111'; ctx.fillRect(0, 0, cv.width, cv.height); } else dotWipe(ctx, cv.width, cv.height, p, '#111111');
      if (k < 1) requestAnimationFrame(f); else done?.();
    };
    requestAnimationFrame(f);
  };
  const hide = () => { cv.classList.remove('is-on'); ctx.clearRect(0, 0, cv.width, cv.height); };
  let incoming = false;
  try { incoming = sessionStorage.getItem('hs-wipe') === '1'; sessionStorage.removeItem('hs-wipe'); } catch {}
  if (incoming) { cv.width = innerWidth; cv.height = innerHeight; cv.classList.add('is-on'); ctx.fillStyle = '#111111'; ctx.fillRect(0, 0, cv.width, cv.height); run(1, 2, 0.42, hide); }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if ((a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || u.protocol !== location.protocol || (u.pathname === location.pathname && u.search === location.search)) return;
    e.preventDefault();
    try { sessionStorage.setItem('hs-wipe', '1'); } catch {}
    run(0, 1, 0.3, () => { location.href = u.href; });
  });
  addEventListener('pageshow', (e) => { if (e.persisted) hide(); });
})();

// ---------- canvases (thumbnails, case heroes, journal art) ----------
initArt();

// ---------- cursor + magnetic buttons (fine pointers, full motion only) ----------
if (finePointer() && !reduced) {
  initCursor();
  $$('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.32);
      yTo((e.clientY - r.top - r.height / 2) * 0.45);
    });
    el.addEventListener('pointerleave', () => { gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.35)' }); });
  });
}

// ---------- live stings (case studies, the reel, journal posts) ----------
if (document.querySelector('[data-sting]')) import('./sting-player.js').then((m) => m.initStings());

// ---------- page modules ----------
const page = document.documentElement.dataset.page;
if (page === 'home') import('./home.js').then((m) => m.initHome({ lenis, reduced }));
if (page === 'work') import('./work-page.js').then((m) => m.initWorkPage({ reduced }));
if (page === '404') import('./game.js').then((m) => m.initGame({ reduced }));
if (page === 'case') {
  const hero = $('.section_case-hero .padding-global');
  if (hero && !reduced) gsap.from(hero.children, { y: 24, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.06, delay: 0.05 });
}

// ---------- footer: Mexico City clock + bouncing letters ----------
(function footer() {
  const clock = $('[data-clock]');
  if (clock) {
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Mexico_City', hour: '2-digit', minute: '2-digit', hour12: false });
    const upd = () => { const d = new Date(); clock.textContent = fmt.format(d); clock.dateTime = d.toISOString(); };
    upd(); setInterval(upd, 15000);
  }
  const word = $('[data-bounce]');
  if (word && !reduced) {
    const letters = $$('span', word);
    ScrollTrigger.create({
      trigger: word, start: 'top 95%',
      onEnter: () => gsap.fromTo(letters, { yPercent: -110 }, { yPercent: 0, duration: 1.2, ease: 'bounce.out', stagger: { each: 0.06, from: 'random' }, overwrite: true }),
    });
    letters.forEach((l) => l.addEventListener('pointerenter', () => gsap.fromTo(l, { yPercent: 0 }, { yPercent: -18, duration: 0.25, ease: 'power2.out', yoyo: true, repeat: 1, overwrite: true })));
  }
})();

// ---------- copy-to-clipboard (contact email) ----------
const toast = $('.toast');
export function showToast(html) {
  if (!toast) return;
  toast.innerHTML = html;
  toast.classList.add('is-on');
  clearTimeout(showToast.t);
  showToast.t = setTimeout(() => toast.classList.remove('is-on'), 2200);
}
$$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  const text = b.dataset.copy;
  const hint = b.getAttribute('aria-describedby') && document.getElementById(b.getAttribute('aria-describedby'));
  const say = (msg, ok) => {
    if (!hint) return;
    if (!hint.dataset.idle) hint.dataset.idle = hint.innerHTML;
    hint.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${ok ? 'check' : 'copy'}"/></svg>${msg}`;
    hint.classList.toggle('is-done', ok);
    clearTimeout(hint._t); hint._t = setTimeout(() => { hint.innerHTML = hint.dataset.idle; hint.classList.remove('is-done'); }, 2600);
  };
  try { await navigator.clipboard.writeText(text); showToast('<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-check"/></svg>Copied ' + text); say('Copied. Paste it into any mail app.', true); }
  catch { showToast('Our address: ' + text); say('Copy blocked here: the address is ' + text, false); }
}));
