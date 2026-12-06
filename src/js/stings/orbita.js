// Órbita FM: two hosts, two dots. They spiral in, lock into orbit, and the orbit shrinks into the
// "o" of a wordmark drawn stroke by stroke (a geometric lowercase built from circles and lines).
// Add a guest and a third dot drops in; the orbit rebalances to three.
import { E, seg, clamp, lerp, INKS, cov, label, TAU } from './engine.js';

const XH = 150, SW = 30; // x-height and stroke of the wordmark, in scene units
// stroke list for "rbita" relative to the wordmark origin (baseline at y = 0); the o is the orbit itself
function strokes(ox) {
  const s = [];
  let x = ox + 150 + 46; // after the o (150 wide)
  // r
  s.push({ l: [x, 0, x, -XH] }, { a: [x + 58, -XH + 58, 58, Math.PI, Math.PI * 1.62] });
  x += 58 + 64;
  // b
  s.push({ l: [x, 0, x, -250] }, { a: [x + 62, -75, 62, Math.PI, Math.PI * 3] });
  x += 124 + 50;
  // i (and its dot, drawn as a filled circle)
  s.push({ l: [x, 0, x, -XH] }, { dot: [x, -XH - 56, 19] });
  x += 50;
  // t
  s.push({ l: [x + 10, -215, x + 10, -32] }, { a: [x + 44, -32, 34, Math.PI, Math.PI * 0.5, true] }, { l: [x - 34, -XH, x + 62, -XH] });
  x += 62 + 50;
  // a (single storey)
  s.push({ a: [x + 62, -75, 62, 0, TAU] }, { l: [x + 124, -XH, x + 124, 0] });
  x += 124;
  return { s, end: x };
}
function drawStroke(ctx, st, p) {
  if (p <= 0) return;
  if (st.l) { const [x1, y1, x2, y2] = st.l; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(lerp(x1, x2, p), lerp(y1, y2, p)); ctx.stroke(); }
  else if (st.a) { const [cx, cy, r, a0, a1, ccw] = st.a; ctx.beginPath(); ctx.arc(cx, cy, r, a0, ccw ? a0 - (a0 - a1) * p : a0 + (a1 - a0) * p, !!ccw); ctx.stroke(); }
  else if (st.dot) { const [cx, cy, r] = st.dot; ctx.beginPath(); ctx.arc(cx, cy, r * E.outBack(p), 0, TAU); ctx.fill(); }
}

export const orbita = {
  slug: 'orbita-fm',
  dur: 8,
  poster: 5.6,
  reel: [0, 6.2],
  cues: [[0, 'Hosts in'], [1.1, 'Orbit'], [2.6, 'Lock-up'], [4.3, 'On air'], [5, 'Rest']],
  toys: { guest: 0, night: 0 },
  look: (S) => (S.state.toys?.night ? { bg: INKS.ink, inks: [INKS.cobalt], angle: 45, lines: 72 } : { bg: INKS.cobalt, inks: [INKS.ink], angle: 45, lines: 72 }),
  lock(S) {
    // wordmark placement: centred, the o's centre is where the orbit ends up
    const w = 150 + 46 + 122 + 174 + 50 + 112 + 124; // matches strokes()
    const sc = Math.min(1.15, (S.W * 0.62) / w);
    const ox = S.cx - (w * sc) / 2, base = S.cy + 60;
    return { sc, ox, base, oc: [ox + 75 * sc, base - 75 * sc], or: 60 * sc };
  },
  orbit(S) {
    const t = S.t, L = this.lock(S);
    const m = E.inOutQuint(seg(t, 2.6, 3.5));
    const cx = lerp(S.cx, L.oc[0], m), cy = lerp(S.cy, L.oc[1], m);
    const R = lerp(230 + 760 * Math.exp(-3.6 * t), L.or, m);
    // fast while they fall in, settling to a resting turn
    const th = -1.2 + t * 3.1 - Math.max(0, t - 4.5) * 2.2;
    const now = S.state.now || 0, gt = S.state.guestT || -9;
    const gp = S.state.toys?.guest ? E.spring(now - gt, 9, 5) : 1 - E.outCubic(clamp((now - gt) * 2.5));
    const gIn = S.state.toys?.guest ? 1 : 0;
    const spread = lerp(Math.PI, (TAU / 3), clamp(gIn ? gp : 1 - (1 - gp)));
    const dots = [[cx + Math.cos(th) * R, cy + Math.sin(th) * R], [cx + Math.cos(th + spread) * R, cy + Math.sin(th + spread) * R]];
    if (gp > 0.01) {
      const ga = th + spread * 2, gx = cx + Math.cos(ga) * R, gy = cy + Math.sin(ga) * R;
      dots.push([lerp(cx, gx, Math.min(1, gp)), lerp(-160, gy, gp)]);
    }
    return { cx, cy, R, dots, m, gp };
  },
  plate(g, S) {
    const t = S.t, O = this.orbit(S);
    // a broadcast glow behind everything
    const gl = g.createRadialGradient(O.cx, O.cy, 10, O.cx, O.cy, 640 - O.m * 240);
    gl.addColorStop(0, cov(0.42 + 0.06 * Math.sin(t * 2.2))); gl.addColorStop(1, cov(0.05));
    g.fillStyle = gl; g.fillRect(0, 0, S.W, S.H);
    // the orbit ring builds up as they circle
    g.strokeStyle = '#000'; g.lineWidth = 46 * (1 - O.m * 0.7);
    g.beginPath(); g.arc(O.cx, O.cy, O.R, 0, TAU); g.stroke();
    g.strokeStyle = cov(0.9 * seg(t, 0.9, 2.4)); g.lineWidth = 16 * (1 - O.m * 0.6);
    g.beginPath(); g.arc(O.cx, O.cy, O.R, 0, TAU); g.stroke();
    // comet trails: where each dot was a moment ago
    for (let k = 1; k <= 14; k++) {
      const P = this.orbit({ ...S, t: S.t - k * 0.03 });
      P.dots.forEach(([x, y]) => { g.fillStyle = cov(0.9 * (1 - k / 15)); g.beginPath(); g.arc(x, y, 30 * (1 - k / 18) * (1 - O.m * 0.5), 0, TAU); g.fill(); });
    }
  },
  overlay(ctx, S) {
    const t = S.t, O = this.orbit(S), L = this.lock(S), night = !!S.state.toys?.night;
    const fade = 1 - seg(t, 7.72, 7.98);
    const paper = INKS.paper;
    // the hosts (and the guest)
    O.dots.forEach(([x, y], i) => { ctx.fillStyle = i === 2 ? INKS.lime : paper; ctx.beginPath(); ctx.arc(x, y, (22 - O.m * 6) * (i === 2 ? 1.05 : 1), 0, TAU); ctx.fill(); });
    // the wordmark draws itself
    if (t > 3.2) {
      ctx.save(); ctx.translate(L.ox, L.base); ctx.scale(L.sc, L.sc);
      ctx.globalAlpha = fade; ctx.strokeStyle = paper; ctx.fillStyle = paper; ctx.lineWidth = SW; ctx.lineCap = 'round';
      // the o: a thin orbit path with the dots on it
      ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(75, -75, 60, 0, TAU * seg(t, 3.2, 3.6)); ctx.stroke();
      ctx.lineWidth = SW;
      const { s } = strokes(0);
      s.forEach((st, i) => drawStroke(ctx, st, E.outCubic(seg(t, 3.35 + i * 0.07, 3.75 + i * 0.07))));
      // accent: a short stroke over the o
      drawStroke(ctx, { l: [86, -XH - 44, 120, -XH - 92] }, E.outCubic(seg(t, 4.0, 4.25)));
      ctx.restore();
      const fa = E.outCubic(seg(t, 4.3, 4.8)) * fade;
      label(ctx, '98.1 FM  ·  CIUDAD DE MÉXICO', L.ox + (1 - fa) * 24, L.base + 92, { px: 30, colour: paper, wt: 500, alpha: fa * 0.9, track: 0.16 });
    }
    // on-air furniture: live bug and lower third
    const on = seg(t, 4.3, 4.6) * fade;
    if (on > 0 && !S.state.noslug) {
      const blink = Math.sin(t * 6) > -0.2;
      ctx.globalAlpha = on;
      ctx.fillStyle = 'rgba(17,17,17,.28)'; ctx.beginPath(); ctx.roundRect(S.W - 238, 44, 186, 50, 25); ctx.fill();
      ctx.fillStyle = blink ? INKS.tomato : 'rgba(255,74,28,.35)'; ctx.beginPath(); ctx.arc(S.W - 210, 69, 9, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
      label(ctx, 'EN VIVO', S.W - 186, 78, { px: 22, colour: paper, wt: 600, track: 0.16, alpha: on });
      const lw = 560 * E.outExpo(seg(t, 4.45, 5.0));
      ctx.globalAlpha = on; ctx.fillStyle = night ? INKS.cobalt : INKS.ink; ctx.fillRect(48, S.H - 150, lw, 92);
      ctx.fillStyle = INKS.lime; ctx.fillRect(48, S.H - 150, 10, 92 * seg(t, 4.45, 4.6)); ctx.globalAlpha = 1;
      if (lw > 400) {
        const guest = O.gp > 0.5 && S.state.toys?.guest;
        label(ctx, guest ? 'MAÑANAS  ·  CON INVITADA' : 'MAÑANAS  ·  7–11 H', 82, S.H - 112, { px: 24, colour: paper, wt: 600, track: 0.14, alpha: seg(t, 4.7, 4.9) * fade });
        label(ctx, guest ? 'Tres voces en cabina' : 'Dos voces, una órbita', 82, S.H - 76, { px: 26, colour: paper, alpha: seg(t, 4.75, 4.95) * 0.8 * fade, track: 0 });
      }
    }
  },
};
