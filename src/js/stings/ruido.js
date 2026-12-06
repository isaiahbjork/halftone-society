// Museo del Ruido: the mark is the lobby's noise level. Quiet rooms print tight, calm rings; a loud
// room spreads them and makes them shake. The wordmark sits inside the smallest ring with the live
// decibel reading at the centre. On the case page your cursor speed (or, opt-in, your microphone)
// takes over the noise.
import { E, seg, clamp, lerp, hash, INKS, cov, label, circleText, TAU } from './engine.js';

// the scripted room: quiet, a school group arrives, it peaks, it empties out
export function roomNoise(t) {
  const j = (hash(Math.floor(t * 9)) - 0.5) * 0.12;
  if (t < 0.8) return 0.06;
  if (t < 2.8) return clamp(lerp(0.06, 0.92, E.inOutCubic(seg(t, 0.8, 2.8))) + j * seg(t, 1.2, 2.8));
  if (t < 4.2) return clamp(0.88 + j);
  if (t < 5.8) return lerp(0.88, 0.16, E.inOutCubic(seg(t, 4.2, 5.8)));
  return 0.16 + 0.05 * Math.max(0, Math.sin((t - 5.8) * 2.2));
}
export const toDb = (n) => Math.round(35 + n * 45);

export const ruido = {
  slug: 'museo-del-ruido',
  dur: 8,
  poster: 6.9,
  reel: [0.6, 6.8],
  cues: [[0, 'Empty lobby'], [0.8, 'School group'], [2.8, 'Peak'], [4.2, 'Emptying'], [5.8, 'Rest']],
  toys: {},
  look: () => ({ bg: INKS.lime, inks: [INKS.ink], angle: 15, lines: 76 }),
  noise(S) {
    const st = S.state;
    if (st.fixedDb != null) return clamp((st.fixedDb - 35) / 45);
    return lerp(roomNoise(S.t), st.live || 0, st.liveMix || 0);
  },
  plate(g, S) {
    const t = S.t, n = this.noise(S);
    const R0 = 214, sp = lerp(30, 68, n), wob = n * n * sp * 0.85;
    const maxR = Math.hypot(S.W, S.H) / 2 + 60;
    const grow = S.state.fixedDb != null ? 1 : E.outCubic(seg(t, 0, 0.7));
    const drift = (t * (8 + n * 70)) % sp;
    g.lineCap = 'round';
    const N = Math.ceil((maxR - R0) / sp) + 1;
    for (let k = 0; k < N; k++) {
      const r = R0 + k * sp + drift;
      if (r > R0 + (maxR - R0) * grow) break;
      const f = 1 - k / N;
      g.strokeStyle = cov(clamp(0.35 + 0.6 * f));
      g.lineWidth = sp * 0.42;
      g.beginPath();
      const freq = 5 + (k % 4), ph = t * (1.5 + n * 6) + k * 0.7;
      for (let s = 0; s <= 96; s++) {
        const a = (s / 96) * TAU, rr = r + Math.sin(a * freq + ph) * wob * (0.4 + 0.6 * hash(k, Math.floor(t * 6)));
        const x = S.cx + Math.cos(a) * rr, y = S.cy + Math.sin(a) * rr;
        s ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    }
    // the inner ring: solid, it holds the name
    g.strokeStyle = cov(1); g.lineWidth = 15;
    g.beginPath(); g.arc(S.cx, S.cy, R0 - 14, 0, TAU * (S.state.fixedDb != null ? 1 : E.outCubic(seg(t, 0, 0.6)))); g.stroke();
  },
  overlay(ctx, S) {
    const t = S.t, n = this.noise(S), db = toDb(n), still = S.state.fixedDb != null;
    const fade = still ? 1 : 1 - seg(t, 7.72, 7.98);
    // decibels at the centre, always live
    const da = still ? 1 : seg(t, 0.2, 0.6) * fade;
    label(ctx, String(db), S.cx, S.cy + 34, { px: 112, colour: INKS.ink, align: 'center', font: 'display', wt: 600, track: -0.02, alpha: da });
    label(ctx, 'dB', S.cx, S.cy + 74, { px: 26, colour: INKS.ink, align: 'center', wt: 600, track: 0.1, alpha: da });
    // the name types itself around the inner ring once the room calms
    const na = still ? 1 : seg(t, 5.4, 6.3) * fade;
    if (na > 0) {
      const txt = 'MUSEO DEL RUIDO  ·  PUEBLA  ·  ';
      const shown = still ? txt : txt.slice(0, Math.ceil(txt.length * na));
      circleText(ctx, shown, S.cx, S.cy, 164, -Math.PI / 2 - 1.2 + (shown.length / txt.length) * 1.2, { px: 27, colour: INKS.ink, wt: 600, font: 'body', spread: 1.16 });
    }
    if (still || S.state.noslug) return;
    // lobby slug and a small meter
    const live = (S.state.liveMix || 0) > 0.5;
    // the slugs sit on small lime plates so the rings never run through them
    ctx.fillStyle = INKS.lime; ctx.fillRect(36, 36, 420, 50); ctx.fillRect(36, S.H - 96, 420, 58);
    label(ctx, live ? (S.state.mic ? 'LIVE  ·  YOUR MICROPHONE' : 'LIVE  ·  YOUR CURSOR') : 'LOBBY MIC 1  ·  9:40 A.M.', 52, 68, { px: 22, colour: INKS.ink, track: 0.14 });
    ctx.fillStyle = 'rgba(17,17,17,.2)'; ctx.fillRect(52, S.H - 70, 260, 10);
    ctx.fillStyle = INKS.ink; ctx.fillRect(52, S.H - 70, 260 * n, 10);
    label(ctx, `${db} dB`, 330, S.H - 58, { px: 22, colour: INKS.ink, wt: 600, track: 0.06 });
  },
};
