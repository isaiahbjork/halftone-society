// Sting players: every <figure data-sting> gets a live canvas, a play/pause button, a timecode, a
// scrub bar with cue points, and the toys its scene offers (pick a set, add a guest, sound, mic).
// data-sting="reel" plays the flagship stings back to back, cut together with halftone dot wipes.
// One shared clock at 30 fps; a player only renders while it is on screen and the tab is visible.
import { Screen, dotWipe, fmtTC, clamp } from './stings/engine.js';
import { sonido } from './stings/sonido.js';
import { cena } from './stings/cena.js';
import { orbita } from './stings/orbita.js';
import { ruido } from './stings/ruido.js';
import { prefersReduced } from './env.js';

export const SCENES = { 'sonido-norte': sonido, 'la-ultima-cena': cena, 'orbita-fm': orbita, 'museo-del-ruido': ruido };
const NAMES = { 'sonido-norte': 'Sonido Norte', 'la-ultima-cena': 'La Última Cena', 'orbita-fm': 'Órbita FM', 'museo-del-ruido': 'Museo del Ruido' };

// the reel: each sting's best stretch, cut on a dot wipe
function reelScene(order = ['sonido-norte', 'la-ultima-cena', 'orbita-fm', 'museo-del-ruido']) {
  const W = 0.34; // half a wipe, seconds
  let at = 0;
  const segs = order.map((slug) => { const s = SCENES[slug], len = s.reel[1] - s.reel[0], o = { slug, s, start: at, len }; at += len; return o; });
  const find = (T) => { for (let i = segs.length - 1; i >= 0; i--) if (T >= segs[i].start) return i; return 0; };
  const sub = (S) => {
    const i = find(S.t), g = segs[i];
    const toys = { ...g.s.toys };
    return { i, g, S2: { ...S, t: g.s.reel[0] + (S.t - g.start), state: { ...S.state, toys, now: S.state.now } } };
  };
  return {
    slug: 'reel', dur: at, poster: segs[0].start + 6.2,
    chapter: (T) => segs[find(T)].slug, names: NAMES,
    cues: segs.map((g) => [g.start, NAMES[g.slug]]),
    toys: {},
    look(S) { const { g, S2 } = sub(S); return g.s.look(S2); },
    plate(gx, S) { const { g, S2 } = sub(S); g.s.plate(gx, S2); },
    overlay(ctx, S) {
      const { i, g, S2 } = sub(S);
      if (g.s.overlay) g.s.overlay(ctx, S2);
      const T = S.t;
      const next = segs[(i + 1) % segs.length], end = g.start + g.len;
      if (T > end - W) { const nl = next.s.look({ ...S2, t: next.s.reel[0] }); dotWipe(ctx, S.W, S.H, (T - (end - W)) / W, nl.bg); }
      else if (T < g.start + W) dotWipe(ctx, S.W, S.H, 1 + (T - g.start) / W, g.s.look(S2).bg);
    },
  };
}

const players = new Set();
let raf = 0, last = 0;
function tick(now) {
  raf = 0;
  if (document.hidden) return;
  const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 30;
  if (now - last >= 31) {
    last = now;
    for (const p of players) if (p.visible) p.step(dt, now / 1000);
  }
  if ([...players].some((p) => p.visible && (p.playing || p.live))) raf = requestAnimationFrame(tick);
}
const wake = () => { if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } };
document.addEventListener('visibilitychange', wake);

function mount(fig) {
  const slug = fig.dataset.sting;
  const scene = slug === 'reel' ? reelScene() : SCENES[slug];
  if (!scene) return;
  const canvas = fig.querySelector('canvas');
  const scr = new Screen(canvas);
  const reduced = prefersReduced();
  const still = fig.dataset.still != null ? +fig.dataset.still : null;
  const state = { toys: { ...scene.toys }, energy: 0, live: 0, liveMix: 0, now: 0, fixedDb: still, mode: fig.dataset.mode, lines: fig.dataset.lines ? +fig.dataset.lines : 0, noslug: fig.hasAttribute('data-noslug') };
  // the reel knows which project is on screen: keep the "now playing" link current, and a click on the art opens that case
  const nowLink = fig.querySelector('[data-now]'), nowName = fig.querySelector('[data-now-name]');
  const caseUrl = (slug) => import.meta.env.BASE_URL + 'work/' + slug + '/';
  let chap = '';
  const syncChapter = () => {
    if (!scene.chapter) return;
    const c = scene.chapter(p.t); if (c === chap) return; chap = c;
    if (nowLink) { nowLink.href = caseUrl(c); nowName.textContent = scene.names[c]; }
    canvas.setAttribute('aria-label', `Studio reel, now playing ${scene.names[c]}`);
  };
  if (fig.hasAttribute('data-chapter-link') && scene.chapter) {
    const scr0 = fig.querySelector('.sting_screen'); scr0.dataset.cursor = 'link'; scr0.style.cursor = 'pointer';
    canvas.addEventListener('click', () => { location.href = caseUrl(scene.chapter(p.t)); });
  }
  const hover = fig.hasAttribute('data-hover');
  if (fig.hasAttribute('data-night')) state.toys.night = 1;
  if (fig.hasAttribute('data-guest')) { state.toys.guest = 1; state.guestT = -99; }
  const $ = (s) => fig.querySelector(s);
  const playBtn = $('[data-sting-play]'), tc = $('[data-sting-tc]'), scrub = $('[data-sting-scrub]'), fill = $('[data-sting-fill]');
  const p = {
    t: still != null ? scene.poster : +(fig.dataset.start ?? scene.poster), playing: false, visible: false, live: false, userPaused: reduced || fig.hasAttribute('data-paused'),
    drawn: false, lastPtr: -99,
    draw() { scr.size(+(fig.dataset.dpr || 1.5)); scr.frame(scene, p.t, state); p.drawn = true; ui(); syncChapter(); },
    step(dt, nowS) {
      state.now = nowS;
      // pointer energy and live noise ease back once the cursor stops
      const idle = nowS - p.lastPtr > 0.25;
      if (idle) { state.energy *= 0.9; if (!state.mic) state.live *= 0.94; }
      if (!state.mic) state.liveMix = clamp(state.liveMix + (nowS - p.lastPtr < 1.4 ? 0.12 : -0.03));
      if (state.mic && p.an) state.live = micLevel(p.an, state.live);
      if (p.playing) {
        const prev = p.t;
        p.t += dt;
        if (p.t >= scene.dur) { p.t = scene.loop ?? 0; p.sched = p.t; }
        if (p.sound && scene.audio && p.actx) {
          const ahead = p.t + 0.15;
          if (p.sched == null || p.sched < prev - 0.2 || p.sched > ahead) p.sched = p.t;
          scene.audio(p.actx, p.gain, p.sched, Math.min(ahead, scene.dur), p.actx.currentTime - p.t, state);
          p.sched = Math.min(ahead, scene.dur);
        }
      }
      p.live = state.liveMix > 0.01 || state.energy > 0.01 || !!state.mic || nowS - (state.guestT || -9) < 2;
      if (p.playing || p.live) p.draw();
    },
  };
  function ui() {
    if (tc) tc.textContent = fmtTC(p.t);
    if (fill) fill.style.transform = `scaleX(${(p.t / scene.dur).toFixed(4)})`;
    if (scrub) { scrub.setAttribute('aria-valuenow', p.t.toFixed(1)); scrub.setAttribute('aria-valuetext', fmtTC(p.t)); }
  }
  const setPlaying = (on) => {
    p.playing = on;
    if (playBtn) {
      playBtn.setAttribute('aria-pressed', String(!on));
      const l = playBtn.querySelector('[data-label]'); if (l) l.textContent = on ? 'Pause' : 'Play';
      playBtn.querySelector('use')?.setAttribute('href', on ? '#i-pause' : '#i-play');
    }
    fig.classList.toggle('is-playing', on);
    if (on) wake();
  };
  // build the cue marks on the scrub bar
  if (scrub) {
    scrub.setAttribute('aria-valuemax', scene.dur.toFixed(1));
    const cues = $('[data-sting-cues]');
    if (cues && scene.cues) cues.innerHTML = scene.cues.map(([t, l]) => `<button type="button" class="sting_cue" style="left:${((t / scene.dur) * 100).toFixed(2)}%" data-cue="${t}" aria-label="Jump to ${l}, ${fmtTC(t)}" data-cursor="link"><span aria-hidden="true">${l}</span></button>`).join('');
    const seek = (e) => { const r = scrub.getBoundingClientRect(); p.t = clamp((e.clientX - r.left) / r.width) * scene.dur * 0.9999; p.sched = null; p.draw(); };
    scrub.addEventListener('pointerdown', (e) => {
      if (e.target.closest('[data-cue]')) return;
      const was = p.playing; setPlaying(false); scrub.setPointerCapture(e.pointerId); seek(e);
      const mv = (ev) => seek(ev);
      const up = () => { scrub.removeEventListener('pointermove', mv); scrub.removeEventListener('pointerup', up); scrub.removeEventListener('pointercancel', up); if (was) setPlaying(true); };
      scrub.addEventListener('pointermove', mv); scrub.addEventListener('pointerup', up); scrub.addEventListener('pointercancel', up);
    });
    scrub.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: -0.5, ArrowRight: 0.5, ArrowDown: -0.5, ArrowUp: 0.5 }[e.key];
      if (d != null) { p.t = clamp(p.t + d * (e.shiftKey ? 4 : 1), 0, scene.dur - 0.01); }
      else if (e.key === 'Home') p.t = 0; else if (e.key === 'End') p.t = scene.dur - 0.01; else return;
      e.preventDefault(); p.sched = null; p.draw();
    });
    fig.addEventListener('click', (e) => { const c = e.target.closest('[data-cue]'); if (!c) return; p.t = +c.dataset.cue + 0.001; p.sched = null; p.draw(); });
  }
  playBtn?.addEventListener('click', (e) => { e.stopPropagation(); p.userPaused = p.playing; setPlaying(!p.playing); if (p.playing && p.t >= scene.dur - 0.05) p.t = 0; });
  // toys
  fig.querySelectorAll('[data-toy]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.toy, v = b.dataset.value != null ? +b.dataset.value : +!state.toys[k];
    state.toys[k] = v;
    if (k === 'guest') state.guestT = performance.now() / 1000;
    fig.querySelectorAll(`[data-toy="${k}"]`).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.value != null ? +x.dataset.value === v : !!v)));
    const l = b.querySelector('[data-label]'); if (l && b.dataset.on) l.textContent = v ? b.dataset.on : b.dataset.off;
    if (k === 'ep' || k === 'act') { p.t = k === 'ep' ? 0 : p.t; p.sched = null; }
    if (!p.playing) setPlaying(true);
    p.draw(); wake();
  }));
  // opt-in sound: a small drum machine playing the pattern the scene is drawing
  const soundBtn = $('[data-sting-sound]');
  soundBtn?.addEventListener('click', async () => {
    p.sound = !p.sound;
    soundBtn.setAttribute('aria-pressed', String(p.sound));
    soundBtn.querySelector('[data-label]').textContent = p.sound ? 'Sound off' : 'Sound on';
    if (p.sound) {
      if (!p.actx) { const AC = window.AudioContext || window.webkitAudioContext; p.actx = new AC(); p.gain = p.actx.createGain(); p.gain.gain.value = 0.35; p.gain.connect(p.actx.destination); }
      await p.actx.resume(); p.sched = null;
      if (!p.playing) setPlaying(true);
    } else p.actx?.suspend();
  });
  // opt-in microphone (Museo del Ruido): the room you are in drives the rings
  const micBtn = $('[data-sting-mic]');
  micBtn?.addEventListener('click', async () => {
    const l = micBtn.querySelector('[data-label]');
    if (state.mic) { p.stream?.getTracks().forEach((tr) => tr.stop()); state.mic = false; p.an = null; micBtn.setAttribute('aria-pressed', 'false'); l.textContent = 'Use my microphone'; return; }
    try {
      p.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AC = window.AudioContext || window.webkitAudioContext; const ac = p.mac || (p.mac = new AC());
      await ac.resume();
      p.an = ac.createAnalyser(); p.an.fftSize = 1024; ac.createMediaStreamSource(p.stream).connect(p.an);
      state.mic = true; state.liveMix = 1; micBtn.setAttribute('aria-pressed', 'true'); l.textContent = 'Stop microphone';
      if (!p.playing) setPlaying(true); wake();
    } catch { l.textContent = 'Microphone blocked'; }
  });
  // the cursor is an input: speed feeds the meter's energy and the museum's noise
  if (!reduced && still == null) {
    let lx = 0, ly = 0, lt = 0;
    canvas.addEventListener('pointermove', (e) => {
      const nt = performance.now() / 1000, d = Math.hypot(e.clientX - lx, e.clientY - ly), dt = Math.max(0.008, nt - lt);
      lx = e.clientX; ly = e.clientY;
      if (nt - lt < 0.2) {
        const v = clamp(d / dt / 2600);
        state.energy = Math.max(state.energy * 0.9, v);
        if (!state.mic) state.live = state.live + (Math.max(v, 0.12) - state.live) * 0.25;
        p.lastPtr = nt;
      }
      lt = nt; wake();
    });
  }
  if (hover && !reduced) {
    fig.addEventListener('pointerenter', () => setPlaying(true));
    fig.addEventListener('pointerleave', () => setPlaying(false));
    fig.addEventListener('focusin', () => setPlaying(true));
    fig.addEventListener('focusout', () => setPlaying(false));
  }
  players.add(p);
  new IntersectionObserver(([e]) => {
    p.visible = e.isIntersecting;
    if (p.visible) {
      if (!p.drawn) p.draw();
      if (still == null && !hover && !p.userPaused && !p.playing) setPlaying(true);
      wake();
    } else if (p.playing && still == null) { setPlaying(false); }
  }, { threshold: 0.25 }).observe(canvas);
  new ResizeObserver(() => { if (p.drawn) p.draw(); }).observe(canvas);
  // back/forward cache can hand the page back with blank canvases
  addEventListener('pageshow', (e) => { if (e.persisted && p.visible) p.draw(); });
  // the cue labels and timecode are useful even before the first frame
  ui();
  fig._player = p;
  return p;
}
function micLevel(an, prev) {
  const buf = new Float32Array(an.fftSize); an.getFloatTimeDomainData(buf);
  let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
  const db = 20 * Math.log10(Math.sqrt(s / buf.length) + 1e-6); // about -70 (quiet) to -10 (loud)
  const v = clamp((db + 62) / 48);
  return prev + (v - prev) * 0.25;
}

document.addEventListener('click', (e) => {
  const c = e.target.closest('[data-cue-for]'); if (!c) return;
  const fig = document.querySelector(`[data-sting="${c.dataset.cueFor}"]`), p = fig?._player; if (!p) return;
  p.t = +c.dataset.cue + 0.001; p.sched = null; p.draw();
  fig.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'center' });
});

export function initStings(root = document) {
  const figs = [...root.querySelectorAll('[data-sting]')];
  if (!figs.length) return;
  // the scenes print type, so wait for the fonts before the first frame; the hero reel waits for the page to settle
  const later = figs.filter((f) => f.hasAttribute('data-defer')), now = figs.filter((f) => !f.hasAttribute('data-defer'));
  document.fonts.ready.then(() => now.forEach(mount));
  if (later.length) {
    const go = () => document.fonts.ready.then(() => ('requestIdleCallback' in window ? requestIdleCallback(() => later.forEach(mount), { timeout: 2500 }) : setTimeout(() => later.forEach(mount), 1200)));
    if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
  }
}
