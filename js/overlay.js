// Everything flat: the counter, the scale bar, the captions and the pinned
// labels. One painter for the page and the video, so both read the same.
import * as S from './story.js';
const { E, smooth, clamp, mix, CHAPTERS } = S;
export const font = { use(px, family = 'Inter Tight', weight = 400) { return `${weight} ${px}px "${family}"`; } };
const CREAM = [255, 243, 234], INK = [74, 26, 24]; const col = (k) => `rgb(${[0, 1, 2].map((i) => Math.round(mix(CREAM[i], INK[i], k))).join(',')})`;

// ---------- labels: [from, to, text, where, direction x, direction y] ----------
const b = (g) => (v) => (v.blend ? v.blend(g) : null), w = (f) => (v) => f(v);
const headAt = (x, y, z) => b((a) => { const h = a.head, H = h.H; return [0, 1, 2].map((i) => h.o[i] + h.X[i] * x * H + h.Y[i] * y * H + (i === 2 ? z * H : 0)); });
export const PINS = [
  { a: 20.0, b: 22.2, text: 'inner cells: the future baby', p: w(() => [0.50, 0.08, 0.05]), dx: 1, dy: -1.2 },
  { a: 25.4, b: 27.2, text: 'empty shell', p: w((v) => v.zona), dx: -1, dy: 1 },
  { a: 35.4, b: 37.4, text: 'lining of the womb', p: w((v) => [0.95, v.lineY + 0.05, 0]), dx: 1, dy: 1.2 },
  { a: 39.6, b: 42.0, text: 'amnion', p: w((v) => [0.30 * v.dl, 0.36 * v.dl, 0]), dx: 1, dy: -1 },
  { a: 39.6, b: 42.0, text: 'disc', p: w((v) => [0.46 * v.dl, 0, 0]), dx: 1.6, dy: 0.1 },
  { a: 39.6, b: 42.0, text: 'yolk sac', p: w((v) => [0.30 * v.dl, -0.40 * v.dl, 0]), dx: 1, dy: 1 },
  { a: 48.2, b: 50.2, text: 'skin and nerves', p: w((v) => [-0.17 * v.dl, 0.03 * v.dl, -0.15 * v.dl]), dx: 0.8, dy: -1.6 },
  { a: 48.4, b: 50.2, text: 'muscle, bone and blood', p: w((v) => [-0.17 * v.dl, -0.018 * v.dl, -0.12 * v.dl]), dx: 1.6, dy: 0.4 },
  { a: 48.6, b: 50.2, text: 'gut and lungs', p: w((v) => [-0.17 * v.dl, -0.065 * v.dl, -0.09 * v.dl]), dx: 1.2, dy: 1.9 },
  { a: 59.6, b: 61.8, text: 'heart', p: w((v) => v.heart), dx: 1, dy: 1 },
  { a: 66.6, b: 69.0, text: 'arm bud', p: b((a) => a.limbs[0].j[2]), dx: -1, dy: -1 },
  { a: 66.8, b: 69.0, text: 'leg bud', p: b((a) => a.limbs[2].j[2]), dx: -1, dy: 1 },
  { a: 67.0, b: 69.0, text: 'tail', p: b((a) => a.tail), dx: 1, dy: 1 },
  { a: 84.4, b: 87.0, text: 'placenta', p: w((v) => v.pp), dx: -1, dy: -1 },
  { a: 110.8, b: 113.4, text: 'cervix', p: w((v) => { const q = v.along(0.52); return [q[0] + v.cervix * 5 / 340, q[1], 0.02]; }), dx: 1, dy: 1, live: (v) => `cervix, ${v.cervix.toFixed(0)} cm open` },
  { a: 116.0, b: 118.4, text: 'pelvis', p: w(() => [0.125, -0.62, 0.02]), dx: 1, dy: 0.2 },
  { a: 130.4, b: 132.4, text: 'placenta', p: w((v) => v.pp), dx: -1, dy: 1 },
];
const ease = (x) => x * x * (3 - 2 * x);
function wrap(ctx, text, max) { const out = []; let l = ''; for (const q of text.split(' ')) { const t = l ? l + ' ' + q : q; if (ctx.measureText(t).width > max && l) { out.push(l); l = q; } else l = t; } if (l) out.push(l); return out; }
function even(ctx, text, max) { const n = wrap(ctx, text, max).length; if (n < 2) return wrap(ctx, text, max); let a = max * 0.4, c = max; for (let i = 0; i < 12; i++) { const m = (a + c) / 2; if (wrap(ctx, text, m).length > n) a = m; else c = m; } return wrap(ctx, text, c); }
export function project(p, view, W, H) { const F = view.F, d = S.sub(p, F.pos), z = S.dot(d, F.fwd); if (z <= 0) return null; const t = Math.tan(view.fov * Math.PI / 360) * z; return [W / 2 + S.dot(d, F.right) / t * H / 2, H / 2 - S.dot(d, F.up) / t * H / 2]; }

/** Paint in CSS pixels. o: { T, view, labels, bottom, top } bottom, top: room kept clear for controls. */
export function paint(ctx, W, H, o) {
  const { T, view } = o, tall = H > W * 1.15, u = tall ? W / 420 : Math.min(H / 640, W / 900), m = tall ? 30 * u : 44 * u, base = H - (o.bottom ?? 0) - (tall ? 118 * u : 42 * u) * (o.film ? 1 : tall ? 0.35 : 0.7), top = (o.top ?? 0) + (o.film && tall ? 118 * u : (tall ? 40 : 44) * u);
  const k = smooth(0.40, 0.56, view.day), inkC = col(k); ctx.save(); ctx.textBaseline = 'alphabetic'; ctx.lineCap = 'butt'; const open = smooth(0.1, 1.1, T), close = o.film ? 1 - smooth(E.end - 0.7, E.end - 0.05, T) : 1;
  const sh = (a) => `rgba(${k > 0.5 ? '255,247,240' : '44,2,10'},${a * Math.abs(2 * k - 1)})`; { const g = ctx.createLinearGradient(0, H * 0.6, 0, H); g.addColorStop(0, sh(0)); g.addColorStop(1, sh(k > 0.5 ? 0.72 : 0.62)); ctx.fillStyle = g; ctx.fillRect(0, H * 0.6, W, H * 0.4 + 1); const gh = tall ? top + 185 * u : H * 0.24; const g2 = ctx.createLinearGradient(0, 0, 0, gh); g2.addColorStop(0, sh(tall ? 0.50 : 0.40)); if (tall) for (const [x, a] of [[0.4, 0.45], [0.62, 0.34], [0.78, 0.18], [0.9, 0.06]]) g2.addColorStop(x, sh(a)); g2.addColorStop(1, sh(0)); ctx.fillStyle = g2; ctx.fillRect(0, 0, W, gh); }
  ctx.fillStyle = ctx.strokeStyle = inkC;

  // the counter: a big number, the doctor's count, and 38 marks that fill week by week
  { const c = S.counter(T); ctx.globalAlpha = open * close; ctx.textAlign = 'left'; const big = (tall ? 45 : 48) * u; ctx.font = font.use(big, 'Instrument Serif'); ctx.fillText(c.big, m - 1.5 * u, top + big * 0.70); const fs = (tall ? 13 : 13.5) * u; ctx.font = font.use(fs, 'Inter Tight', 600); ctx.fillText(c.small, m, top + big * 0.70 + fs * 1.75); ctx.font = font.use(fs, 'Inter Tight', 400); ctx.globalAlpha *= 0.86; ctx.fillText(c.dr, m, top + big * 0.70 + fs * 3.15);
    ctx.globalAlpha = open * close; const n = 38, tw = (tall ? W - 2 * m : 250 * u), ty = top + big * 0.70 + fs * 4.35, wk = S.days(T) / 7; for (let i = 0; i <= n; i++) { const x = m + tw * i / n, on = clamp(wk - i + 0.5); ctx.globalAlpha = open * close * mix(0.34, 1, on); const h = (i % 10 === 0 ? 8 : 5) * u; ctx.fillRect(x - 0.6 * u, ty, 1.25 * u, h); } ctx.globalAlpha = open * close; const x = m + tw * clamp(wk / n); ctx.beginPath(); ctx.moveTo(x, ty + 11 * u); ctx.lineTo(x - 4 * u, ty + 17 * u); ctx.lineTo(x + 4 * u, ty + 17 * u); ctx.fill(); }

  // scale bar
  const css = view.mmPerPx * (view.pxPerCss || 1), sb = S.scaleBar(css, 92 * u); ctx.globalAlpha = 0.95 * open * close; ctx.lineWidth = Math.max(1.2, 1.5 * u); const sx = W - m - sb.px, sy = tall ? base - 108 * u : base; ctx.beginPath(); ctx.moveTo(sx, sy - 5 * u); ctx.lineTo(sx, sy); ctx.lineTo(sx + sb.px, sy); ctx.lineTo(sx + sb.px, sy - 5 * u); ctx.stroke(); ctx.font = font.use((tall ? 13.5 : 14) * u, 'Inter Tight', 600); ctx.textAlign = 'right'; ctx.fillText(sb.label, W - m, sy - 12 * u);

  // caption: a name and one plain sentence
  const ci = S.chapterAt(T), c = CHAPTERS[ci], next = CHAPTERS[ci + 1] ? CHAPTERS[ci + 1].at : 999, t0 = T - c.at - (ci === 0 ? 0.4 : 0.1), a = ease(clamp(t0 / 0.5)) * (1 - ease(clamp((T - next + 0.4) / 0.38))) * close;
  if (a > 0.003 && o.caption !== false) { ctx.globalAlpha = a; ctx.textAlign = 'left'; const lift = (1 - ease(clamp(t0 / 0.65))) * 10 * u, fs = (tall ? 17 : 17.5) * u, max = tall ? W - 2 * m : Math.min(W * 0.5, 480 * u); ctx.font = font.use(fs); const lines = even(ctx, c.line, max), lh = fs * 1.36, y0 = tall ? base - 36 * u : base - (lines.length - 1) * lh; lines.forEach((l, i) => ctx.fillText(l, m, y0 + i * lh + lift)); ctx.font = font.use((tall ? 34 : 37) * u, 'Instrument Serif'); ctx.fillText(c.name, m - 1 * u, y0 - fs * 1.62 + lift); }

  // pinned labels
  if (o.labels !== false) for (const p of PINS) { const v = ease(clamp((T - p.a) / 0.35)) * (1 - ease(clamp((T - p.b) / 0.35))); if (v < 0.004) continue; const at = p.p(view); if (!at) continue; const q = project(at, view, W, H); if (!q || q[0] < 10 || q[1] < 10 || q[0] > W - 10 || q[1] > H - 10) continue; const L = 30 * u; ctx.font = font.use((tall ? 14.5 : 14.5) * u, 'Inter Tight', 600); const text = p.live ? p.live(view) : p.text, tw = ctx.measureText(text).width; let dx = p.dx; if (q[0] + dx * L + tw + 8 * u > W - 8 * u && dx > 0) dx = -dx; if (q[0] + dx * L - tw - 8 * u < 8 * u && dx < 0) dx = -dx;
    const ex = q[0] + dx * L, ey = q[1] + p.dy * L; ctx.globalAlpha = v * 0.95; ctx.lineWidth = 1.2 * u; ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(ex, ey); ctx.stroke(); ctx.beginPath(); ctx.arc(q[0], q[1], 2.4 * u, 0, 7); ctx.fill(); ctx.textAlign = dx > 0 ? 'left' : 'right'; ctx.shadowColor = sh(0.8); ctx.shadowBlur = 7 * u; ctx.fillText(text, ex + (dx > 0 ? 5 : -5) * u, ey + 5 * u); ctx.shadowBlur = 0; }
  ctx.restore();
}
