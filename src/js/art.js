// Halftone art engine. Every project thumbnail, the case-study heroes, the journal art,
// the loader and the showreel are drawn by this one module: a scalar field f(x, y, t) in
// [0,1] is printed as a rotated dot screen, one or two inks, like an offset press.

export const INK = {
  paper: '#F2EDE4',
  ink: '#111111',
  tomato: '#FF4A1C',
  cobalt: '#2340FF',
  lime: '#E6FF4F',
};

const TAU = Math.PI * 2;
export const LOOP = 4; // seconds, every motif loops seamlessly on this period

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// deterministic per-project randomness
export function rng(seed) {
  let s = 0;
  for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// Text mask cache for the "type" motif (sampled once per word + aspect).
const maskCache = new Map();
function textMask(word, aspect) {
  const key = word + '|' + aspect.toFixed(2);
  if (maskCache.has(key)) return maskCache.get(key);
  const H = 160, W = Math.round(H * aspect);
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = H * 0.95;
  g.font = `700 ${size}px "Clash Display", "Arial Black", sans-serif`;
  const w = g.measureText(word).width;
  if (w > W * 0.86) size *= (W * 0.86) / w;
  g.font = `700 ${size}px "Clash Display", "Arial Black", sans-serif`;
  g.fillText(word, W / 2, H * 0.54);
  const d = g.getImageData(0, 0, W, H).data;
  const m = new Float32Array(W * H);
  for (let i = 0; i < m.length; i++) m[i] = d[i * 4] / 255;
  const out = { W, H, m };
  maskCache.set(key, out);
  return out;
}

// Photo fields: a small grayscale WebP per project (public/media/work/<slug>.webp), read once into
// luminance and printed through the same screen as every other motif. Loaded lazily per canvas.
export const FIELDS = new Map();
const pending = new Map();
export function loadField(slug, base) {
  if (FIELDS.has(slug)) return Promise.resolve(FIELDS.get(slug));
  if (pending.has(slug)) return pending.get(slug);
  const pr = new Promise((res) => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => {
      const W = im.naturalWidth, H = im.naturalHeight;
      const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, W, H).data, m = new Float32Array(W * H);
      for (let i = 0; i < m.length; i++) m[i] = d[i * 4] / 255;
      const f = { W, H, m }; FIELDS.set(slug, f); res(f);
    };
    im.onerror = () => res(null);
    im.src = base + 'media/work/' + slug + '.webp';
  });
  pending.set(slug, pr);
  return pr;
}
function sampleField(f, x, y, a, zoom, dx, dy) {
  // cover-fit the field into the frame, (x, y) centred, y in [-.5,.5]
  const fa = f.W / f.H, xx = (x - dx) / zoom, yy = (y - dy) / zoom;
  const u = a > fa ? xx / a + 0.5 : xx / fa + 0.5;
  const v = a > fa ? yy / (a / fa) + 0.5 : yy + 0.5;
  const X = Math.min(f.W - 1, Math.max(0, u * f.W)), Y = Math.min(f.H - 1, Math.max(0, v * f.H));
  const i = (X | 0), j = (Y | 0), fx = X - i, fy = Y - j, i2 = Math.min(f.W - 1, i + 1), j2 = Math.min(f.H - 1, j + 1);
  const m = f.m, W = f.W;
  return (m[j * W + i] * (1 - fx) + m[j * W + i2] * fx) * (1 - fy) + (m[j2 * W + i] * (1 - fx) + m[j2 * W + i2] * fx) * fy;
}

// ---------- motifs: (x, y) centred, y in [-.5,.5], x in [-a/2, a/2]; p = phase 0..TAU ----------
const MOTIFS = {
  orb(x, y, p, o) {
    const cx = 0.06 * Math.sin(p), cy = 0.03 * Math.cos(p * 2);
    const R = 0.36, dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy;
    if (d2 < R * R) {
      const z = Math.sqrt(R * R - d2);
      const lx = Math.cos(p + o.r * TAU) * 0.7, ly = -0.55, lz = 0.62 + 0.2 * Math.sin(p);
      const ln = Math.hypot(lx, ly, lz);
      const sh = (dx * lx + dy * ly + z * lz) / (R * ln);
      return clamp(0.92 - sh * 1.05);
    }
    // cast shadow on the floor
    const sx = (x - cx - 0.12) / 0.42, sy = (y - 0.42) / 0.07;
    return clamp(0.55 - Math.sqrt(sx * sx + sy * sy) * 0.55) ;
  },
  rings(x, y, p) {
    const d = Math.hypot(x, y);
    return clamp((0.5 + 0.5 * Math.cos(d * 34 - p * 2)) * smooth(0.62, 0.05, d) * 1.1);
  },
  wave(x, y, p) {
    const h = 0.12 * Math.sin(x * 7 + p) + 0.05 * Math.sin(x * 15 - p * 2);
    const surf = y - h;
    if (surf < 0) return clamp(0.08 + 0.15 * (0.5 + 0.5 * Math.sin(x * 22 + y * 30 - p * 3)) * smooth(-0.4, 0, surf));
    return clamp(0.22 + surf * 1.3);
  },
  bars(x, y, p, o, a) {
    const n = 9, u = (x / a + 0.5) * n, i = Math.floor(u), fu = u - i;
    if (fu < 0.16 || fu > 0.84 || i < 0 || i >= n) return 0.04;
    const h = 0.25 + 0.6 * Math.abs(Math.sin(p * (1 + (i % 3)) + i * 1.7 + o.r * 6));
    const top = 0.5 - h;
    return y > top ? clamp(0.45 + (y - top) * 0.9) : 0.04;
  },
  spiral(x, y, p) {
    const d = Math.hypot(x, y), th = Math.atan2(y, x);
    return clamp((0.5 + 0.5 * Math.sin(th * 2 + d * 30 - p * 2)) * smooth(0.58, 0.12, d) + 0.05);
  },
  burst(x, y, p, o) {
    const d = Math.hypot(x, y), th = Math.atan2(y, x);
    const rays = 0.5 + 0.5 * Math.cos(th * (10 + Math.floor(o.r * 6)) + p);
    const pulse = 0.5 + 0.5 * Math.sin(p - d * 9);
    return clamp(rays * smooth(0.6, 0.0, d) * (0.6 + 0.4 * pulse) + smooth(0.1, 0.0, d));
  },
  grid(x, y, p, o, a) {
    const s = 0.2, i = Math.floor((x + a) / s), j = Math.floor((y + 1) / s);
    const fx = ((x + a) / s) % 1, fy = ((y + 1) / s) % 1;
    const inset = fx > 0.1 && fx < 0.9 && fy > 0.1 && fy < 0.9;
    const v = 0.5 + 0.5 * Math.sin(p + (i + j) * 0.8 + o.r * 4);
    return inset ? clamp(v * 0.95 + 0.05) : 0.02;
  },
  stripes(x, y, p, o, a) {
    const band = 0.5 + 0.5 * Math.sin((x * 0.8 + y) * 16 - p * 2);
    const train = smooth(0.32, 0.26, Math.abs(y + 0.04 * Math.sin(p)));
    return clamp(band * (0.25 + 0.75 * train));
  },
  twin(x, y, p) {
    const ax = 0.2 * Math.cos(p), ay = 0.12 * Math.sin(p);
    const s = 0.018 / ((x - ax) ** 2 + (y - ay) ** 2 + 1e-4) + 0.018 / ((x + ax) ** 2 + (y + ay) ** 2 + 1e-4);
    return clamp(smooth(0.35, 1.4, s) * 0.9 + smooth(2.2, 6, s) * 0.1);
  },
  // the project's photo: a slow push-in and drift on hover, and a light band of tone that travels through it
  photo(x, y, p, o, a) {
    const f = o.field; if (!f) return 0;
    const zoom = 1.04 + 0.035 * (0.5 - 0.5 * Math.cos(p));
    const L = sampleField(f, x, y, a, zoom, 0.02 * Math.sin(p), 0.012 * Math.sin(p * 2));
    const band = 0.06 * Math.sin(x * 4 + y * 3 - p);
    const v = o.dark ? L : 1 - L;
    return clamp(Math.pow(clamp(v + band), 1.15) * 1.04);
  },
  type(x, y, p, o, a) {
    const mk = o.mask; if (!mk) return 0;
    const u = Math.floor((x / a + 0.5) * mk.W), v = Math.floor((y + 0.5) * mk.H);
    const m = u >= 0 && v >= 0 && u < mk.W && v < mk.H ? mk.m[v * mk.W + u] : 0;
    const sweep = 0.5 + 0.5 * Math.sin(x * 5 - y * 2 - p);
    return clamp(m * (0.45 + 0.55 * sweep) + (1 - m) * 0.06 * sweep);
  },
};
export const MOTIF_NAMES = Object.keys(MOTIFS);

// Palette per accent. Lime never prints on paper (no contrast), so it gets ink or lime grounds.
export function palette(accent, variant = 0) {
  const A = INK[accent] || INK.tomato;
  if (accent === 'lime') {
    return variant % 2 === 0
      ? { bg: INK.lime, inks: [INK.ink] }
      : { bg: INK.ink, inks: [INK.lime] };
  }
  switch (variant % 3) {
    case 0: return { bg: INK.paper, inks: [A, INK.ink] };
    case 1: return { bg: A, inks: [INK.ink] };
    default: return { bg: INK.ink, inks: [A] };
  }
}

/**
 * Draw one frame.
 * @param ctx 2D context  @param w,h device pixels
 * @param spec { motif, accent, variant, seed, word, pitch? }
 * @param t seconds
 */
export function drawArt(ctx, w, h, spec, t = 0) {
  const a = w / h;
  const o = spec._o || (spec._o = { r: rng(spec.seed || spec.motif)() });
  if (spec.motif === 'type' && (!o.mask || o.maskA !== a)) { o.mask = textMask(spec.word || 'HS', a); o.maskA = a; }
  const pal = palette(spec.accent, spec.variant || 0);
  let motif = spec.motif;
  if (spec.layer === 'mark') { if (motif === 'type' && (!o.mask || o.maskA !== a)) { o.mask = textMask(spec.word || 'HS', a); o.maskA = a; } }
  else if (spec.photo) { o.field = FIELDS.get(spec.seed); if (o.field) motif = 'photo'; o.dark = pal.bg === INK.ink; }
  const f = MOTIFS[motif] || MOTIFS.orb;
  const p = ((t % LOOP) / LOOP) * TAU;
  // photos print on a finer screen (about 70 lines across the short side) so the picture reads; motifs stay coarse
  const pitch = spec.pitch || (motif === 'photo' ? Math.max(3.5, Math.min(w, h) / 72) : Math.max(5, Math.min(w, h) / (spec.density || 34)));

  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, w, h);

  const light = pal.bg === INK.paper || pal.bg === INK.lime;
  pal.inks.forEach((ink, li) => {
    const ang = (li === 0 ? 15 : 45) * Math.PI / 180;
    const cs = Math.cos(ang), sn = Math.sin(ang);
    const diag = Math.hypot(w, h) / 2;
    const n = Math.ceil(diag / pitch) + 1;
    const cx = w / 2, cy = h / 2;
    const rMax = pitch * 0.62;
    if (li > 0 && light) ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = ink;
    ctx.beginPath();
    for (let j = -n; j <= n; j++) {
      for (let i = -n; i <= n; i++) {
        const gx = i * pitch, gy = j * pitch;
        const X = cx + gx * cs - gy * sn, Y = cy + gx * sn + gy * cs;
        if (X < -rMax || Y < -rMax || X > w + rMax || Y > h + rMax) continue;
        const x = (X / w - 0.5) * a, y = Y / h - 0.5;
        let v = f(x, y, p, o, a);
        // second ink carries only the shadows, offset in phase, like a key plate
        if (li > 0) v = clamp((v - 0.45) * 1.6);
        if (v < 0.03) continue;
        const r = Math.sqrt(v) * rMax;
        ctx.moveTo(X + r, Y);
        ctx.arc(X, Y, r, 0, TAU);
      }
    }
    ctx.fill();
  });
  ctx.globalCompositeOperation = 'source-over';
  if (spec.layer === 'mark' && spec.mark) drawMarkCentre(ctx, w, h, spec, pal);
  else if (motif === 'photo' && spec.mark && spec.layer !== 'plain') drawMark(ctx, w, h, spec, pal);
}

// The client's wordmark, set solid over the printed photo in the bottom-left corner, like a lockup on a
// poster: paper on dark or accent grounds, ink on paper and lime.
function drawMark(ctx, w, h, spec, pal) {
  const lines = String(spec.mark).split('\n');
  const pad = Math.min(w, h) * 0.075;
  let size = Math.min(h * 0.12, w * 0.15);
  ctx.font = `600 ${size}px "Clash Display", "Arial Black", sans-serif`;
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const maxW = w - pad * 2;
  if (widest > maxW * 0.8) { size *= (maxW * 0.8) / widest; ctx.font = `600 ${size}px "Clash Display", "Arial Black", sans-serif`; }
  const lh = size * 0.88;
  const light = pal.bg === INK.paper || pal.bg === INK.lime;
  // a solid plate behind the mark keeps it readable over any part of the photo
  const plateW = Math.max(...lines.map((l) => ctx.measureText(l).width)) + size * 0.5;
  const plateH = lh * lines.length + size * 0.36;
  ctx.fillStyle = light ? pal.bg : (pal.bg === INK.ink ? pal.inks[0] : INK.ink);
  ctx.fillRect(pad, h - pad - plateH, plateW, plateH);
  ctx.fillStyle = light ? INK.ink : (pal.bg === INK.ink ? INK.ink : pal.bg);
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  lines.forEach((l, i) => ctx.fillText(l, pad + size * 0.25, h - pad - plateH + size * 0.18 + lh * (i + 1) - size * 0.12));
}

// The mark on its own: the wordmark set large and solid over the project's motion motif, quieted
function drawMarkCentre(ctx, w, h, spec, pal) {
  const lines = String(spec.mark).split('\n');
  ctx.fillStyle = pal.bg; ctx.globalAlpha = 0.55; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;
  let size = h * (lines.length > 1 ? 0.3 : 0.36);
  const font = (z) => `600 ${z}px "Clash Display", "Arial Black", sans-serif`;
  ctx.font = font(size);
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  if (widest > w * 0.78) { size *= (w * 0.78) / widest; ctx.font = font(size); }
  const lh = size * 0.9, light = pal.bg === INK.paper || pal.bg === INK.lime;
  ctx.fillStyle = light ? INK.ink : pal.bg === INK.ink ? pal.inks[0] : INK.paper;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const top = h / 2 - (lh * (lines.length - 1)) / 2;
  lines.forEach((l, i) => ctx.fillText(l, w / 2, top + lh * i + size * 0.04));
  ctx.textAlign = 'left';
}

export function specFor(project, i = 0) {
  // the four flagships open on their own motion (meter, table type, orbit, rings), not a photo
  return { motif: project.motif, accent: project.accent, variant: project.variant ?? (i % 3), seed: project.slug, word: project.word, mark: project.mark, photo: !project.flag };
}
