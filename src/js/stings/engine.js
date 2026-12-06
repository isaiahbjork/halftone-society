// Sting engine. Each flagship's motion is authored as a timeline of vector shapes drawn into a small
// offscreen "plate" (red channel = first ink, green = second ink). Every frame the plate is read back
// and printed as a dot screen, the way a press would; type and UI are drawn crisp on top. So a sting is
// real choreography (springs, cuts, holds) that still comes out of the studio's halftone language.
// Scene units: the frame is H = 900 units tall and W = 900 * aspect wide, centred on cx.

export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const E = {
  outExpo: (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)),
  inExpo: (x) => (x <= 0 ? 0 : Math.pow(2, 10 * x - 10)),
  outCubic: (x) => 1 - Math.pow(1 - x, 3),
  inCubic: (x) => x * x * x,
  inOutCubic: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  inOutQuint: (x) => (x < 0.5 ? 16 * x ** 5 : 1 - Math.pow(-2 * x + 2, 5) / 2),
  outBack: (x) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); },
  // damped spring from 0 to 1, s = seconds since release
  spring: (s, k = 11, d = 5.5) => (s <= 0 ? 0 : 1 - Math.exp(-d * s) * Math.cos(k * s)),
};
// deterministic hash noise, so any frame can be scrubbed to and looks the same every time
export const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

export const INKS = { paper: '#F2EDE4', ink: '#111111', tomato: '#FF4A1C', cobalt: '#2340FF', lime: '#E6FF4F' };
// plate colour helpers: a = first ink coverage, b = second ink coverage (0..1)
export const cov = (a = 0, b = 0, alpha = 1) => `rgba(${Math.round(a * 255)},${Math.round(b * 255)},0,${alpha})`;

export class Screen {
  constructor(canvas) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.plate = document.createElement('canvas');
    this.pg = this.plate.getContext('2d', { willReadFrequently: true });
  }
  size(dprCap = 1.5) {
    const r = this.c.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    const w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
    if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; }
    this.cssW = r.width;
  }
  // draw scene at time t. state carries toys, pointer and live inputs
  frame(scene, t, state = {}) {
    const { c, ctx, plate, pg } = this;
    const w = c.width, h = c.height;
    const H = 900, W = (H * w) / h;
    const S = { W, H, cx: W / 2, cy: H / 2, t, state, scene };
    const look = scene.look(S);
    // dot pitch in device px: about `lines` dots down the short side, never finer than 4 px
    const pitch = Math.max(4, Math.min(w, h) / (state.lines || look.lines || 70));
    const pw = Math.ceil((w / pitch) * 2), ph = Math.ceil((h / pitch) * 2);
    if (plate.width !== pw || plate.height !== ph) { plate.width = pw; plate.height = ph; }
    pg.setTransform(1, 0, 0, 1, 0, 0);
    pg.globalCompositeOperation = 'source-over'; pg.globalAlpha = 1; pg.filter = 'none';
    pg.fillStyle = '#000'; pg.fillRect(0, 0, pw, ph);
    pg.setTransform(pw / W, 0, 0, ph / H, 0, 0);
    S.k = pw / W; // plate px per unit, for blur sizes
    scene.plate(pg, S);
    pg.filter = 'none';
    const data = pg.getImageData(0, 0, pw, ph).data;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.fillStyle = look.bg; ctx.fillRect(0, 0, w, h);
    const lightGround = look.bg === INKS.paper || look.bg === INKS.lime;
    (look.inks || []).forEach((ink, ch) => {
      if (!ink) return;
      const ang = ((look.angle ?? 15) + ch * 30) * Math.PI / 180;
      const cs = Math.cos(ang), sn = Math.sin(ang);
      const n = Math.ceil(Math.hypot(w, h) / 2 / pitch) + 1;
      const rMax = pitch * (look.dot === 'led' ? 0.42 : 0.62);
      const sx = pw / w, sy = ph / h;
      if (ch > 0 && lightGround) ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = ink;
      ctx.beginPath();
      for (let j = -n; j <= n; j++) {
        for (let i = -n; i <= n; i++) {
          const gx = i * pitch, gy = j * pitch;
          const X = w / 2 + gx * cs - gy * sn, Y = h / 2 + gx * sn + gy * cs;
          if (X < -rMax || Y < -rMax || X > w + rMax || Y > h + rMax) continue;
          const px = (X * sx) | 0, py = (Y * sy) | 0;
          if (px < 0 || py < 0 || px >= pw || py >= ph) continue;
          const v = data[(py * pw + px) * 4 + ch] / 255;
          if (v < 0.04) continue;
          const r = Math.sqrt(v) * rMax;
          ctx.moveTo(X + r, Y); ctx.arc(X, Y, r, 0, TAU);
        }
      }
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    });
    ctx.setTransform(w / W, 0, 0, h / H, 0, 0);
    if (scene.overlay) scene.overlay(ctx, S);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
  }
}

// a halftone dot wipe across the whole frame (used between reel cuts). p: 0 -> 1 covers, 1 -> 2 uncovers
export function dotWipe(ctx, W, H, p, colour) {
  if (p <= 0 || p >= 2) return;
  const cell = 46, cols = Math.ceil(W / cell) + 1, rows = Math.ceil(H / cell) + 1;
  ctx.fillStyle = colour; ctx.beginPath();
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = i * cell + (j % 2 ? cell / 2 : 0), y = j * cell * 0.87;
    const d = (x / W) * 0.7 + (y / H) * 0.3; // diagonal front, left to right
    const k = p <= 1 ? clamp(p * 1.6 - d * 0.6) : 1 - clamp((p - 1) * 1.6 - d * 0.6);
    if (k <= 0) continue;
    const r = E.inOutCubic(k) * cell * 0.75;
    ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU);
  }
  ctx.fill();
}

// shared type helpers for the crisp layer
export const FONT = {
  display: (wt, px) => `${wt} ${px}px "Clash Display", "Arial Black", sans-serif`,
  body: (wt, px) => `${wt} ${px}px "Switzer", Arial, sans-serif`,
  serif: (px) => `italic 400 ${px}px "Instrument Serif", Georgia, serif`,
};
export function label(ctx, text, x, y, { px = 22, colour = INKS.paper, font = 'body', wt = 500, align = 'left', track = 0.08, alpha = 1, base = 'alphabetic', maxW = 0 } = {}) {
  if (alpha <= 0) return;
  ctx.globalAlpha = alpha;
  const f = (z) => (font === 'serif' ? FONT.serif(z) : FONT[font](wt, z));
  ctx.font = f(px);
  if (maxW) { const w = ctx.measureText(text).width * (1 + track); if (w > maxW) { px *= maxW / w; ctx.font = f(px); } }
  ctx.fillStyle = colour; ctx.textAlign = align; ctx.textBaseline = base;
  if ('letterSpacing' in ctx) ctx.letterSpacing = (track * px).toFixed(1) + 'px';
  ctx.fillText(text, x, y);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.globalAlpha = 1;
}
// text set around a circle, starting at angle a0, used for seals and ring marks
export function circleText(ctx, text, cx, cy, r, a0, { px = 28, colour = INKS.ink, wt = 600, font = 'display', alpha = 1, spread = 1 } = {}) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.font = font === 'body' ? FONT.body(wt, px) : FONT.display(wt, px);
  ctx.fillStyle = colour; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const chars = [...text]; const total = ctx.measureText(text).width * spread;
  let a = a0 - total / r / 2;
  for (const ch of chars) {
    const cw = ctx.measureText(ch).width * spread;
    a += cw / r / 2;
    ctx.save(); ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.rotate(a + Math.PI / 2); ctx.fillText(ch, 0, 0); ctx.restore();
    a += cw / r / 2;
  }
  ctx.restore();
}
export const fmtTC = (t, fps = 25) => {
  const s = Math.max(0, t), m = Math.floor(s / 60), sec = Math.floor(s % 60), f = Math.floor((s % 1) * fps);
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}:${String(f).padStart(2, '0')}`;
};
