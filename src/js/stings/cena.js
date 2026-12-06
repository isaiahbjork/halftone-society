// La Última Cena: a 9-second cut-down of the main titles. A dinner table seen from above, printed
// in tablecloth blue. Each credit sits on an object, and on every card something leaves the table,
// snatched out of frame. The title seal lands on the last platter, then only the bill is left.
import { E, seg, clamp, lerp, INKS, cov, label, circleText, TAU, hash } from './engine.js';

// objects in table units (0,0 = centre of the table)
const OBJ = {
  platter: { k: 'plate', x: 0, y: 10, r: 178 },
  plateA: { k: 'plate', x: -480, y: -190, r: 118 },
  plateB: { k: 'plate', x: 470, y: -205, r: 118 },
  plateC: { k: 'plate', x: -505, y: 225, r: 118 },
  plateD: { k: 'plate', x: 505, y: 215, r: 118 },
  glassA: { k: 'glass', x: -300, y: -300, r: 44 },
  glassB: { k: 'glass', x: 650, y: -30, r: 44 },
  knife: { k: 'knife', x: -335, y: -175, a: 0.06 },
  forks: { k: 'fork', x: 330, y: 200, a: -0.05 },
  bread: { k: 'bread', x: -140, y: -305 },
  candle: { k: 'candle', x: 190, y: -290 },
  salt: { k: 'salt', x: -250, y: 290 },
  napkin: { k: 'napkin', x: -720, y: 0, a: -0.12 },
  bill: { k: 'bill', x: 245, y: 300, a: 0.14 },
};
// the card list: credit, the object it is printed on, and what gets snatched at the end of the card
const CARDS = [
  { t: 0.0, end: 1.0, on: 'napkin', role: 'Canal Prisma', name: 'presenta' },
  { t: 1.0, end: 2.0, on: 'plateA', role: 'Con', name: 'Ana Robles' },
  { t: 2.0, end: 3.0, on: 'plateB', role: 'Con', name: 'Joaquín Lara' },
  { t: 3.0, end: 4.0, on: 'plateC', role: 'Música', name: 'Tere Gaona' },
  { t: 4.0, end: 5.0, on: 'plateD', role: 'Fotografía', name: 'Iker Montaño' },
  { t: 5.0, end: 6.0, on: 'platter', role: 'Escrita por', name: 'Paula Ibarra' },
];
const FIRST = ['knife', 'glassA', 'bread', 'candle', 'glassB', 'forks'];
const LAST = [['plateC', 6.35], ['plateA', 6.55], ['plateB', 6.72], ['plateD', 6.9], ['salt', 7.05], ['napkin', 7.15], ['platter', 7.3]];

// each episode snatches the first six objects in a different order
function steals(ep) {
  const order = FIRST.slice();
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(hash(ep, i) * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const m = new Map(order.map((k, i) => [k, CARDS[i].end - 0.3]));
  LAST.forEach(([k, t]) => m.set(k, t));
  return m;
}
function snatched(o, key, t, when) {
  const ts = when.get(key);
  if (ts == null) return { dx: 0, dy: 0, rot: 0, gone: false };
  const nudge = Math.sin(seg(t, ts - 0.12, ts) * Math.PI) * 10;
  const s = E.inCubic(seg(t, ts, ts + 0.34));
  const len = Math.hypot(o.x, o.y) || 1, ux = o.x / len, uy = o.y / len;
  return { dx: (ux * 1500 * s) - ux * nudge, dy: (uy * 1100 * s) - uy * nudge, rot: s * 0.7 * (hash(o.x) > 0.5 ? 1 : -1), gone: s >= 1 };
}

function camera(S) {
  const t = S.t;
  // fit the whole table inside the visible frame (inside the scope bars when there are any)
  const visH = S.H - 2 * Math.max(0, (S.H - S.W / 2.39) / 2);
  const fit = Math.min(1, S.W / 1720, visH / 860);
  const push = fit * (1 + 0.07 * (t / 9));
  const end = E.inOutCubic(seg(t, 7.35, 8.6));
  const b = OBJ.bill;
  const sc = lerp(push, 1.85 * Math.max(fit, 0.7), end);
  return { sc, x: S.cx - lerp(0, b.x, end) * sc, y: S.cy - lerp(0, b.y, end) * sc, rot: lerp(-0.018 + 0.012 * (t / 9), -b.a, end) };
}
const apply = (g, cam) => { g.translate(cam.x, cam.y); g.rotate(cam.rot); g.scale(cam.sc, cam.sc); };

function drawObj(g, o, S) {
  switch (o.k) {
    case 'plate': {
      g.fillStyle = cov(0, 0.4); g.save(); g.filter = `blur(${(10 * S.k).toFixed(1)}px)`; g.beginPath(); g.arc(14, 18, o.r * 1.02, 0, TAU); g.fill(); g.restore();
      g.fillStyle = '#000'; g.beginPath(); g.arc(0, 0, o.r, 0, TAU); g.fill();
      g.strokeStyle = cov(0.62); g.lineWidth = o.r * 0.07; g.beginPath(); g.arc(0, 0, o.r * 0.86, 0, TAU); g.stroke();
      g.strokeStyle = cov(0.22); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, o.r * 0.62, 0, TAU); g.stroke();
      break;
    }
    case 'glass': {
      g.fillStyle = cov(0.14); g.beginPath(); g.arc(0, 0, o.r, 0, TAU); g.fill();
      g.strokeStyle = cov(0.7); g.lineWidth = 7; g.beginPath(); g.arc(0, 0, o.r, 0, TAU); g.stroke();
      g.fillStyle = '#000'; g.beginPath(); g.ellipse(-o.r * 0.35, -o.r * 0.35, o.r * 0.22, o.r * 0.1, -0.8, 0, TAU); g.fill();
      break;
    }
    case 'knife': g.fillStyle = cov(0, 0.8); g.beginPath(); g.roundRect(-9, -130, 18, 260, 9); g.fill(); g.fillStyle = cov(0, 0.35); g.fillRect(-9, -130, 18, 120); break;
    case 'fork': {
      g.fillStyle = cov(0, 0.8); g.beginPath(); g.roundRect(-8, -40, 16, 170, 8); g.fill();
      for (let i = -1.5; i <= 1.5; i++) g.fillRect(i * 9 - 3, -120, 6, 84);
      g.fillRect(-16, -48, 32, 14);
      break;
    }
    case 'bread': g.fillStyle = cov(0.5, 0.2); g.beginPath(); g.ellipse(0, 0, 78, 52, 0.3, 0, TAU); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 6; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 26 - 12, -26); g.lineTo(i * 26 + 12, 26); g.stroke(); } break;
    case 'candle': {
      // a pool of light: the cloth's print thins out around the flame
      const gl = g.createRadialGradient(0, 0, 10, 0, 0, 190); gl.addColorStop(0, 'rgba(0,0,0,1)'); gl.addColorStop(0.55, 'rgba(0,0,0,.7)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(0, 0, 190, 0, TAU); g.fill();
      g.fillStyle = cov(0, 0.7); g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(0, 0, 18, 0, TAU); g.fill();
      break;
    }
    case 'salt': g.fillStyle = cov(0, 0.65); g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.fill(); g.fillStyle = '#000'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(Math.cos(i * 1.26) * 10, Math.sin(i * 1.26) * 10, 3, 0, TAU); g.fill(); } break;
    case 'napkin': g.fillStyle = cov(0, 0.3); g.fillRect(12, 14, 190, 300); g.fillStyle = '#000'; g.fillRect(0, 0, 190, 300); g.fillStyle = cov(0.55); g.fillRect(0, 0, 190, 12); g.fillRect(0, 288, 190, 12); g.strokeStyle = cov(0.2); g.lineWidth = 3; g.beginPath(); g.moveTo(95, 12); g.lineTo(95, 288); g.stroke(); break;
    case 'bill': {
      g.fillStyle = cov(0, 0.3); g.fillRect(10, 12, 150, 230);
      g.fillStyle = '#000'; g.fillRect(0, 0, 150, 230);
      g.fillStyle = cov(0, 0.5); for (let i = 0; i < 7; i++) { g.fillRect(18, 34 + i * 20, 70 + hash(i) * 30, 5); g.fillRect(118, 34 + i * 20, 16, 5); }
      g.fillRect(18, 190, 114, 8);
      break;
    }
  }
}
// the napkin and bill are drawn from their corner, the rest from their centre
const ORIGIN = { napkin: [-95, -150], bill: [-75, -115] };

export const cena = {
  slug: 'la-ultima-cena',
  dur: 9,
  poster: 6.6,
  reel: [0.6, 8.6],
  cues: [[0, 'Presenta'], [1, 'Ana'], [2, 'Joaquín'], [3, 'Música'], [4, 'Foto'], [5, 'Guion'], [6, 'Title'], [7.4, 'The bill']],
  toys: { ep: 1 },
  look: () => ({ bg: INKS.paper, inks: [INKS.cobalt, INKS.ink], angle: 15, lines: 78 }),
  plate(g, S) {
    const when = steals(S.state.toys?.ep ?? 1), cam = camera(S);
    g.save(); apply(g, cam);
    // gingham: two sets of bands, added where they cross
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = cov(0.2);
    for (let x = -1800; x < 1800; x += 120) g.fillRect(x, -1400, 60, 2800);
    for (let y = -1400; y < 1400; y += 120) g.fillRect(-1800, y, 3600, 60);
    g.globalCompositeOperation = 'source-over';
    for (const [key, o] of Object.entries(OBJ)) {
      const s = snatched(o, key, S.t, when);
      if (s.gone) continue;
      g.save(); g.translate(o.x + s.dx, o.y + s.dy); g.rotate((o.a || 0) + s.rot);
      if (ORIGIN[o.k]) g.translate(...ORIGIN[o.k]);
      drawObj(g, o, S); g.restore();
    }
    g.restore();
  },
  overlay(ctx, S) {
    const t = S.t, ep = S.state.toys?.ep ?? 1, when = steals(ep), cam = camera(S);
    ctx.save(); apply(ctx, cam);
    for (const c of CARDS) {
      const a = seg(t, c.t + 0.08, c.t + 0.3) * (1 - seg(t, c.end - 0.12, c.end + 0.04));
      if (a <= 0) continue;
      const o = OBJ[c.on], s = snatched(o, c.on, t, when);
      const y = (1 - E.outCubic(seg(t, c.t + 0.08, c.t + 0.5))) * 14;
      ctx.save(); ctx.translate(o.x + s.dx, o.y + s.dy + y); ctx.rotate((o.a || 0) * 0.5);
      label(ctx, c.role.toUpperCase(), 0, -26, { px: 17, colour: INKS.cobalt, align: 'center', track: 0.22, alpha: a });
      label(ctx, c.name, 0, 34, { px: o.r > 150 ? 64 : 52, colour: INKS.ink, align: 'center', font: 'serif', track: 0, alpha: a, maxW: o.k === 'napkin' ? 170 : o.r * 1.62 });
      ctx.restore();
    }
    // the title seal lands on the platter
    const sa = seg(t, 6.05, 6.3) * (1 - seg(t, 7.18, 7.3));
    if (sa > 0) {
      const o = OBJ.platter, s = snatched(o, 'platter', t, when), sc = lerp(1.25, 1, E.outBack(seg(t, 6.05, 6.45)));
      ctx.save(); ctx.translate(o.x + s.dx, o.y + s.dy); ctx.scale(sc, sc); ctx.rotate(-0.25 + t * 0.06);
      circleText(ctx, 'LA ÚLTIMA CENA  ·  CANAL PRISMA  ·  OCHO EPISODIOS  ·  ', 0, 0, 150, -Math.PI / 2, { px: 19, colour: INKS.cobalt, wt: 600, font: 'body', alpha: sa, spread: 1.15 });
      ctx.rotate(0.25 - t * 0.06);
      label(ctx, 'La Última', 0, -6, { px: 62, colour: INKS.ink, align: 'center', font: 'serif', track: 0, alpha: sa });
      label(ctx, 'Cena', 0, 52, { px: 62, colour: INKS.ink, align: 'center', font: 'serif', track: 0, alpha: sa });
      ctx.restore();
    }
    // the bill, alone, and the stamp on the brass hit
    const b = OBJ.bill, ba = seg(t, 7.45, 7.7);
    if (ba > 0) {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a);
      label(ctx, 'LA CUENTA', 0, -78, { px: 13, colour: INKS.ink, align: 'center', track: 0.3, alpha: ba });
      const st = seg(t, 7.85, 8.05);
      if (st > 0) {
        const k = lerp(2.2, 1, E.outBack(st));
        ctx.save(); ctx.translate(0, 20); ctx.rotate(-0.32); ctx.scale(k, k); ctx.globalAlpha = Math.min(1, st * 2) * 0.92;
        ctx.strokeStyle = INKS.tomato; ctx.lineWidth = 4; ctx.strokeRect(-66, -22, 132, 44);
        label(ctx, 'SIN PAGAR', 0, 9, { px: 22, colour: INKS.tomato, align: 'center', wt: 600, font: 'display', track: 0.06, alpha: 0.92 });
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
    // scope letterbox and the episode slug
    const bar = Math.max(0, (S.H - S.W / 2.39) / 2);
    if (bar > 0) { ctx.fillStyle = INKS.ink; ctx.fillRect(0, 0, S.W, bar); ctx.fillRect(0, S.H - bar, S.W, bar); }
    if (S.state.noslug) return;
    label(ctx, `EP. ${String(ep).padStart(2, '0')}`, S.W - 48, Math.max(bar, 0) + (bar ? -22 : 60), { px: 20, colour: bar ? INKS.paper : INKS.ink, align: 'right', alpha: 0.75, track: 0.2 });
    label(ctx, 'MAIN TITLES  ·  CUT-DOWN', 48, Math.max(bar, 0) + (bar ? -22 : 60), { px: 20, colour: bar ? INKS.paper : INKS.ink, alpha: 0.75, track: 0.2 });
  },
};
