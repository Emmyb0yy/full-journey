// Small maths shared by every module. Vectors are plain arrays.
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const smoother = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * t * (t * (6 * t - 15) + 10); };
export const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Monotone cubic through rows [t, a, b, ...]; returns the row of values at t. */
export function curve(P, t) {
  const n = P.length; if (t <= P[0][0]) return P[0].slice(1); if (t >= P[n - 1][0]) return P[n - 1].slice(1);
  let i = 0; while (i < n - 2 && t > P[i + 1][0]) i++;
  const a = P[i], b = P[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, p = P[Math.max(0, i - 1)], q = P[Math.min(n - 1, i + 2)], out = [];
  const h00 = (1 + 2 * u) * (1 - u) * (1 - u), h10 = u * (1 - u) * (1 - u), h01 = u * u * (3 - 2 * u), h11 = u * u * (u - 1);
  const hm = (x, y) => (x * y <= 0 ? 0 : 2 * x * y / (x + y));
  for (let c = 1; c < a.length; c++) { const s1 = (b[c] - a[c]) / h, s0 = i === 0 ? s1 : (a[c] - p[c]) / (a[0] - p[0]), s2 = i + 2 >= n ? s1 : (q[c] - b[c]) / (q[0] - b[0]); out.push(h00 * a[c] + h10 * h * hm(s0, s1) + h01 * b[c] + h11 * h * hm(s1, s2)); }
  return out;
}
