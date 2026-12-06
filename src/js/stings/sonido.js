// Sonido Norte: the festival mark is a level meter. Nine bars jump to the set that is playing, then
// collapse into the icon while the name lights up on a 9-column LED grid. The letters keep metering
// to the beat (the tops flicker, the silhouette holds), then rest with one bar ticking.
import { E, seg, clamp, lerp, hash, INKS, cov, label, TAU } from './engine.js';

const GLYPHS = {
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  N: ['#...#', '##..#', '##..#', '#.#.#', '#..##', '#..##', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
};
export const ACTS = [
  { name: 'Los Cerros', bpm: 96 },
  { name: 'Nora Vélez', bpm: 124 },
  { name: 'Sal de Uvas', bpm: 140 },
];

// nine frequency bands driven by a kick on every beat, a snare on 2 and 4, hats on the eighths
function level(i, t, bpm, energy = 0) {
  if (t < 0) return 0;
  const bt = (t * bpm) / 60, beat = Math.floor(bt), ph = bt - beat;
  const kick = Math.exp(-ph * 5.5);
  const e8 = bt * 2 - Math.floor(bt * 2), hat = Math.exp(-e8 * 9);
  const snare = beat % 2 === 1 ? Math.exp(-ph * 4) : 0;
  const low = Math.max(0, 1 - i / 3.4), mid = Math.exp(-((i - 4) ** 2) / 3), high = Math.max(0, (i - 4.4) / 4);
  const n = hash(i, Math.floor(bt * 4)) * 0.28;
  return clamp(0.1 + 0.78 * kick * low + 0.62 * snare * mid + 0.55 * hat * high + n * (0.6 + 0.4 * mid) + energy * 0.35 * hash(i, Math.floor(t * 14)), 0.04, 1);
}
// peak-hold caps: the highest recent level, falling under gravity
function peak(i, t, bpm, energy) {
  let m = 0;
  for (let k = 0; k < 7; k++) { const dt = k * 0.07; m = Math.max(m, level(i, t - dt, bpm, energy) - 2.6 * dt * dt); }
  return m;
}

export const sonido = {
  slug: 'sonido-norte',
  dur: 8,
  poster: 6.9,
  reel: [0.2, 6.6],
  cues: [[0.3, 'Drop'], [3.4, 'Collapse'], [4.4, 'Name meters'], [6.4, 'Rest']],
  toys: { act: 1 },
  look: () => ({ bg: INKS.ink, inks: [INKS.tomato], angle: 0, lines: 64 }),
  layout(S) {
    const cols = 35, c = Math.min(30, (S.W * 0.8) / cols);
    const x0 = S.cx - (cols * c) / 2, y0 = S.cy - 8 * c - 30;
    return { c, x0, y0 };
  },
  bars(S) {
    // the big meter, and where its bars land in the lockup (the icon after NORTE)
    const span = Math.min(S.W * 0.74, 1500), bw = span / 9, base = S.H * 0.86;
    const L = this.layout(S), ix = L.x0 + 30 * L.c, iy = L.y0 + 16 * L.c, iw = 5 * L.c;
    return { span, bw, base, x0: S.cx - span / 2, ix, iy, iw, ih: 7 * L.c };
  },
  plate(g, S) {
    const { t, state } = S, act = ACTS[state.toys?.act ?? 1], bpm = act.bpm, en = state.energy || 0;
    const bt = (t * bpm) / 60, kick = t > 0.3 ? Math.exp(-(bt - Math.floor(bt)) * 5) : 0;
    if (state.mode === 'icon') {
      const fg = g.createRadialGradient(S.cx, S.H, 10, S.cx, S.H, S.H);
      fg.addColorStop(0, cov(0.25 + 0.4 * kick)); fg.addColorStop(1, cov(0));
      g.fillStyle = fg; g.fillRect(0, 0, S.W, S.H); return;
    }
    const B = this.bars(S);
    const grow = E.spring(t - 0.3, 12, 6.5);
    const m = E.inOutQuint(seg(t, 3.4, 4.3));
    const off = seg(t, 7.72, 7.98);
    // stage haze: two beams from the rig, breathing with the kick
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.filter = `blur(${(14 * S.k).toFixed(1)}px)`;
    g.fillStyle = cov(0.07 + 0.13 * kick + en * 0.08);
    const sw = Math.sin(t * 0.7) * 160;
    g.beginPath(); g.moveTo(S.cx - 520 + sw, -40); g.lineTo(S.cx - 420 + sw, -40); g.lineTo(S.cx + 260 + sw * 0.4, S.H + 40); g.lineTo(S.cx - 120 + sw * 0.4, S.H + 40); g.fill();
    g.beginPath(); g.moveTo(S.cx + 520 - sw, -40); g.lineTo(S.cx + 430 - sw, -40); g.lineTo(S.cx - 200 - sw * 0.4, S.H + 40); g.lineTo(S.cx + 160 - sw * 0.4, S.H + 40); g.fill();
    // floor glow on every kick
    const fg = g.createRadialGradient(S.cx, S.H * 0.95, 10, S.cx, S.H * 0.95, S.W * 0.5);
    fg.addColorStop(0, cov(0.5 * kick * (1 - m * 0.6))); fg.addColorStop(1, cov(0));
    g.fillStyle = fg; g.fillRect(0, 0, S.W, S.H);
    g.restore();
    // the nine bars, flying into the icon slot as the name lights up
    if (t > 0.3 && m < 0.999) {
      for (let i = 0; i < 9; i++) {
        const lv = level(i, t, bpm, en) * grow;
        const bx = B.x0 + i * B.bw + B.bw * 0.19, bw = B.bw * 0.62, bh = Math.max(4, lv * S.H * 0.7);
        const tx = B.ix + (i * B.iw) / 9 + (B.iw / 9) * 0.2, tw = (B.iw / 9) * 0.6, th = B.ih * (0.35 + 0.65 * level(i, t, bpm, en));
        const x = lerp(bx, tx, m), w = lerp(bw, tw, m), h = lerp(bh, th, m), y = lerp(B.base, B.iy, m) - h;
        const gr = g.createLinearGradient(0, y, 0, y + h);
        gr.addColorStop(0, cov(0.5)); gr.addColorStop(1, cov(0.95));
        g.fillStyle = gr; g.fillRect(x, y, w, h);
      }
    }
    // a warm pool behind the lockup once the name is lit
    if (m > 0) {
      // an LED wall: the whole panel glows faintly behind the name, brighter on the kick
      const L = this.layout(S), my = L.y0 + 8 * L.c;
      g.save(); g.globalCompositeOperation = 'lighter';
      g.translate(S.cx, my); g.scale(1.9, 1);
      const pg = g.createRadialGradient(0, 0, 10, 0, 0, 520);
      const a = 0.085 * m * (1 - off) + 0.05 * kick * m;
      pg.addColorStop(0, cov(a)); pg.addColorStop(0.55, cov(a * 0.45)); pg.addColorStop(1, cov(0));
      g.fillStyle = pg; g.fillRect(-S.W, -S.H, S.W * 2, S.H * 2);
      g.restore();
    }
  },
  overlay(ctx, S) {
    const { t, state } = S, act = ACTS[state.toys?.act ?? 1], bpm = act.bpm, en = state.energy || 0;
    if (state.mode === 'icon') {
      // the sticker: just the nine bars, still unmistakably the festival at 40 px
      const span = Math.min(S.W, S.H) * 0.72, bw = span / 9, x0 = S.cx - span / 2, base = S.cy + span / 2;
      ctx.fillStyle = INKS.tomato;
      for (let i = 0; i < 9; i++) { const lv = 0.3 + 0.7 * level(i, t + 0.4, bpm, en); ctx.fillRect(x0 + i * bw + bw * 0.16, base - span * lv, bw * 0.68, span * lv); }
      return;
    }
    const B = this.bars(S), L = this.layout(S), m = E.inOutQuint(seg(t, 3.4, 4.3));
    const bt = (t * bpm) / 60, onBeat = bt - Math.floor(bt) < 0.18;
    // corner slugs, like a stage monitor
    if (!state.noslug) {
      // slugs sit on ink plates so the stage haze never runs through them
      ctx.fillStyle = INKS.ink; ctx.fillRect(40, 38, 470, 46); ctx.fillRect(S.W - 420, 38, 380, 46);
      label(ctx, 'SONIDO NORTE 2026  ·  MAIN STAGE', 56, 70, { px: 22, colour: INKS.paper, alpha: 0.85 });
      ctx.fillStyle = onBeat && t > 0.3 ? INKS.tomato : 'rgba(242,237,228,.25)';
      ctx.beginPath(); ctx.arc(S.W - 56 - 6, 63, 8, 0, TAU); ctx.fill();
      label(ctx, `${act.name.toUpperCase()}  ${bpm} BPM`, S.W - 82, 70, { px: 22, align: 'right', alpha: 0.85 });
    }
    // peak caps and the frequency ruler while the meter is big
    const grow = E.spring(t - 0.3, 12, 6.5);
    if (t > 0.3 && m < 0.6) {
      const a = 1 - m / 0.6;
      ctx.fillStyle = INKS.paper; ctx.globalAlpha = a;
      for (let i = 0; i < 9; i++) {
        const pk = peak(i, t, bpm, en) * grow;
        const x = B.x0 + i * B.bw + B.bw * 0.19, w = B.bw * 0.62;
        ctx.fillRect(x, B.base - pk * S.H * 0.7 - 16, w, 7);
      }
      ctx.globalAlpha = 1;
      const hz = ['40', '80', '160', '320', '640', '1.2k', '2.5k', '5k', '10k'];
      ctx.globalAlpha = a; ctx.fillStyle = INKS.ink; ctx.fillRect(B.x0, B.base + 14, B.span, 36); ctx.globalAlpha = 1;
      hz.forEach((h, i) => label(ctx, h, B.x0 + (i + 0.5) * B.bw, B.base + 40, { px: 18, align: 'center', alpha: 0.7 * a }));
    }
    // the LED name: 9-column grid, lit by a sweep, then metering with the beat
    const sweep = seg(t, 3.55, 4.35) * 37, unsweep = seg(t, 7.72, 7.98) * 37;
    if (sweep > 0) {
      const lines = ['SONIDO', 'NORTE'];
      const metering = t > 4.4 && t < 6.4 ? 1 : t >= 6.4 ? Math.max(0, 1 - (t - 6.4) * 3) : 0;
      lines.forEach((word, li) => {
        [...word].forEach((ch, k) => {
          const gl = GLYPHS[ch];
          for (let col = 0; col < 5; col++) {
            const C = k * 6 + col; // grid column 0..35
            const lit = C < sweep && C >= unsweep;
            // each letter column meters on the band under it
            const band = Math.min(8, Math.floor(C / 4));
            const lv = 0.42 + 0.58 * level(band, t, bpm, en);
            for (let row = 0; row < 7; row++) {
              const on = gl[row][col] === '#';
              const x = L.x0 + C * L.c, y = L.y0 + (li * 9 + row) * L.c;
              let a = on ? (lit ? 1 : 0.1) : 0.07;
              if (on && lit && metering && (6 - row) / 6 > lv) a = lerp(1, 0.5, metering);
              if (lit && C > sweep - 1.5 && t < 4.5) a = Math.min(1, a + 0.4);
              ctx.globalAlpha = a;
              ctx.fillStyle = on ? INKS.tomato : INKS.paper;
              const bw = L.c * 0.56, bh = L.c * 0.84;
              ctx.beginPath(); ctx.roundRect(x + (L.c - bw) / 2, y + (L.c - bh) / 2, bw, bh, bw * 0.3); ctx.fill();
            }
          }
        });
      });
      ctx.globalAlpha = 1;
      // the icon: the same nine bars, small and crisp, still alive
      const ia = seg(t, 4.0, 4.4) * (1 - seg(t, 7.72, 7.9));
      if (ia > 0) {
        ctx.globalAlpha = ia; ctx.fillStyle = INKS.tomato;
        for (let i = 0; i < 9; i++) {
          let lv = 0.35 + 0.65 * level(i, t, bpm, en);
          if (t > 6.4) lv = lerp(lv, [0.5, 0.7, 0.9, 1, 0.8, 0.6, 0.75, 0.55, 0.4][i] + (i === 4 ? 0.12 * Math.max(0, Math.sin((t - 6.4) * 2.6)) : 0), seg(t, 6.4, 6.8));
          const w = (B.iw / 9) * 0.6, h = B.ih * lv;
          ctx.fillRect(B.ix + (i * B.iw) / 9 + (B.iw / 9) * 0.2, B.iy - h, w, h);
        }
        ctx.globalAlpha = 1;
      }
      label(ctx, 'MONTERREY  ·  41 ACTOS  ·  3 ESCENARIOS', L.x0, L.y0 + 16 * L.c + 66, { px: 24, alpha: seg(t, 4.3, 4.8) * (1 - seg(t, 7.7, 7.85)) * 0.85 });
    }
  },
  // a drum machine that plays the same pattern the bars are following (opt-in sound)
  audio(actx, out, from, to, when0, state) {
    const bpm = ACTS[state.toys?.act ?? 1].bpm, step = 60 / bpm / 2;
    for (let k = Math.ceil(Math.max(0.3, from) / step); k * step < to; k++) {
      const te = k * step, at = when0 + te;
      if (te < 0.3) continue;
      if (k % 2 === 0) kick(actx, out, at);
      if (k % 4 === 2) snare(actx, out, at);
      hat(actx, out, at, k % 2 ? 0.5 : 0.25);
    }
  },
};

function noiseBuf(actx) {
  if (actx._noise) return actx._noise;
  const b = actx.createBuffer(1, actx.sampleRate * 0.3, actx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return (actx._noise = b);
}
function kick(actx, out, at) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.frequency.setValueAtTime(140, at); o.frequency.exponentialRampToValueAtTime(42, at + 0.14);
  g.gain.setValueAtTime(0.9, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.32);
  o.connect(g).connect(out); o.start(at); o.stop(at + 0.34);
}
function snare(actx, out, at) {
  const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
  s.buffer = noiseBuf(actx); f.type = 'bandpass'; f.frequency.value = 1800;
  g.gain.setValueAtTime(0.5, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.16);
  s.connect(f).connect(g).connect(out); s.start(at); s.stop(at + 0.18);
}
function hat(actx, out, at, v) {
  const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
  s.buffer = noiseBuf(actx); f.type = 'highpass'; f.frequency.value = 7000;
  g.gain.setValueAtTime(0.22 * v, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.05);
  s.connect(f).connect(g).connect(out); s.start(at); s.stop(at + 0.06);
}
