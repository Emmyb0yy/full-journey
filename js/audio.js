// The sound, worked out sample by sample from the film's own timeline.
// Three layers, kept apart: a very quiet bed of long low notes, the small wet
// sounds of what is happening on screen, and the heart. The bed steps aside
// for the first heartbeat, which starts in near silence. There is no wind, no
// rush and no noise anywhere except three soft breaths. No recordings.
import * as S from './story.js';
const { E, smooth, rng } = S;
const TAU = 6.283185, hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
// long chords by film second: [from, midi notes]
const PAD = [[0, [50, 57, 65]], [16, [46, 53, 62]], [29, [48, 55, 63]], [44.4, [50, 57, 65]], [66, [53, 57, 60]], [82.4, [50, 57, 66]], [94.6, [55, 59, 62]], [108.6, [45, 52, 60]], [121.4, [53, 57, 60, 65]], [133.4, [53, 60, 65, 69]]];
/** Beats of the drawn heart, so what you hear is what you see. */
export const beats = () => { const b = []; for (let t = E.beat; t < 123; t += 1 / 1.35) b.push(t); return b; };
/** How present the bed is: gone for the first heartbeat, back by week five. */
export const bed = (t) => smooth(0, 2.5, t) * (1 - 0.97 * smooth(54.6, 57.6, t) * (1 - smooth(65, 73, t))) * (1 - 0.45 * smooth(108, 110, t) * (1 - smooth(121, 122.5, t)));
/** How hard the heart is heard: alone and close at first, then underneath. */
export const heartLevel = (t) => 0.40 + 0.60 * (1 - smooth(65, 75, t)) - 0.12 * smooth(84, 96, t) + 0.24 * smooth(108.6, 112, t) - 0.52 * smooth(120.6, 122.8, t);

/** Left and right for film seconds 0 to E.end, already at the level the film uses. only: 'bed', 'womb' or 'heart' gives one layer. */
const ease = (x) => { const a = Math.abs(x); return a < 0.55 ? x : Math.sign(x) * (0.55 + 0.27 * Math.tanh((a - 0.55) / 0.27)); }; // rounds the very tip of a peak, nothing else
export function synth(sr = 48000, only = '') {
  const n = Math.ceil(E.end * sr), L = new Float32Array(n), R = new Float32Array(n), r = rng(404), want = (k) => !only || only === k;
  // ---------- the bed ----------
  if (want('bed')) PAD.forEach(([from, notes], k) => { const to = PAD[k + 1] ? PAD[k + 1][0] : E.end + 9, a = Math.max(0, Math.floor((from - 2.5) * sr)), b = Math.min(n, Math.floor((to + 3) * sr));
    notes.forEach((m, j) => { const f = hz(m), d = 1.0014 + 0.0005 * j, g = 0.0125 / (1 + j * 0.25); let p = 0.13 * j, q = 0.31 * j; const w = 0.05 + 0.017 * j;
      for (let i = a; i < b; i++) { const t = i / sr, e = smooth(from - 2.5, from + 2.5, t) * (1 - smooth(to - 2.5, to + 2.5, t)) * bed(t) * (0.8 + 0.2 * Math.sin(TAU * w * t + j * 2)); p += f / sr; q += f * d / sr; if (e < 1e-5) continue; const x = Math.sin(TAU * p) + 0.16 * Math.sin(TAU * 2 * p), y = Math.sin(TAU * q) + 0.16 * Math.sin(TAU * 2 * q); L[i] += g * e * (0.75 * x + 0.35 * y); R[i] += g * e * (0.75 * y + 0.35 * x); } }); });
  // ---------- voices for what happens on screen ----------
  const wL = new Float32Array(n), wR = new Float32Array(n); const put = (t0, len, pan, fn) => { const k0 = Math.floor(t0 * sr), a = Math.cos(pan * 1.5708) * 1.2, b = Math.sin(pan * 1.5708) * 1.2; for (let i = 0; i < len * sr; i++) { const k = k0 + i; if (k < 0) continue; if (k >= n) break; const x = fn(i / sr); wL[k] += x * a; wR[k] += x * b; } };
  // a drop: one round tone whose pitch slides up, like water closing over itself
  const drop = (t0, f0, f1, dur, g, pan = 0.5) => { let p = 0; put(t0, dur * 6, pan, (t) => { p += (f1 + (f0 - f1) * Math.exp(-t / (dur * 0.7))) / sr; return Math.sin(TAU * p) * Math.exp(-t / dur) * smooth(0, 0.007, t) * g; }); };
  // a touch: soft, low, cushioned
  const touch = (t0, f0, f1, dur, g, pan = 0.5) => { let p = 0; put(t0, dur * 6, pan, (t) => { p += (f1 + (f0 - f1) * Math.exp(-t / 0.05)) / sr; const x = Math.sin(TAU * p); return (x + 0.28 * Math.sin(TAU * 2 * p) * Math.exp(-t / (dur * 0.6))) * Math.exp(-t / dur) * smooth(0, 0.012, t) * g; }); };
  // a chime: a felt hammer on glass, few overtones
  const chime = (t0, m, dur, g, pan = 0.5) => { const f = hz(m); put(t0, dur * 5, pan, (t) => (Math.sin(TAU * f * t) + 0.12 * Math.sin(TAU * f * 2.002 * t) * Math.exp(-t * 4)) * Math.exp(-t / dur) * smooth(0, 0.018, t) * g); };
  if (want('womb')) {
    // every split: the cell stretches, then two drops part to either side
    [[1.2, 250], [E.c4a, 285], [E.c4b, 310], [E.c8a, 345], [E.c8b - 0.5, 380], [E.c16a, 420], [E.c16b - 0.4, 460], [E.c32a, 505]].forEach(([t, f], i) => { const g = 0.105 - i * 0.004; drop(t, f * 0.62, f, 0.13, g, 0.32); drop(t + 0.17, f * 0.74, f * 1.19, 0.12, g * 0.85, 0.68); touch(t, 120, 84, 0.10, 0.05); });
    // the ball presses together: small drops, closer and closer
    { let t = E.comp0 + 0.2, d = 0.42; while (t < E.comp1) { drop(t, 420 + 160 * r(), 620 + 260 * r(), 0.045, 0.026, 0.25 + 0.5 * r()); t += d; d *= 0.90; } }
    // the hollow fills: bubbles that rise
    { let t = E.cav0 + 0.3; while (t < E.cav1 + 0.6) { const u = (t - E.cav0) / (E.cav1 - E.cav0); drop(t, 190 + 150 * u + 50 * r(), 330 + 330 * u + 90 * r(), 0.07 + 0.04 * r(), 0.040 + 0.012 * r(), 0.2 + 0.6 * r()); t += 0.34 + 0.26 * r(); } }
    // the shell gives, a few small taps, then free
    for (const [t, g] of [[23.6, 0.05], [24.1, 0.035], [24.35, 0.045], [25.0, 0.03], [25.5, 0.035], [26.3, 0.028], [27.0, 0.03]]) { touch(t, 330, 210, 0.030, g, 0.35 + 0.3 * r()); } drop(E.hatch1 - 0.3, 170, 300, 0.22, 0.10);
    // it lands on something soft, and sinks
    touch(E.land, 130, 72, 0.26, 0.12); for (let i = 0; i < 6; i++) touch(E.sink0 + 0.7 + i * 0.75, 96, 66, 0.16, 0.055 - i * 0.004); drop(38.2, 150, 240, 0.25, 0.05, 0.4); drop(39.4, 180, 290, 0.25, 0.045, 0.62);
    // cells slip through the groove
    { let t = E.streak0 + 0.3; while (t < E.streak1 - 0.2) { drop(t, 340 + 200 * r(), 480 + 330 * r(), 0.045 + 0.02 * r(), 0.050 + 0.018 * r(), 0.15 + 0.7 * r()); t += 0.17 + 0.17 * r(); } }
    // the zip: light ticks that climb, and fall silent before the heart
    { let t = E.zip0, k = 0; while (t < 56.7) { const u = (t - E.zip0) / (56.7 - E.zip0); touch(t, 300 + 260 * u, 240 + 220 * u, 0.024, 0.105 * (1 - 0.60 * u), 0.38 + 0.24 * (k % 2)); t += 0.21 - 0.09 * u; k++; } }
    // weeks pass: a chime here and there
    [[70.6, 69], [77.2, 72], [82.6, 74], [101.4, 71]].forEach(([t, m], i) => { chime(t, m, 1.5, 0.026, i % 2 ? 0.65 : 0.35); chime(t + 0.42, m - 5, 1.6, 0.020, i % 2 ? 0.35 : 0.65); });
    // it turns over in the water, then kicks
    for (const t of [83.6, 85.8, 87.4]) { drop(t, 120, 190, 0.20, 0.045, 0.3 + 0.4 * r()); drop(t + 0.22, 160, 250, 0.15, 0.03, 0.3 + 0.4 * r()); }
    for (const [t, g] of [[86.3, 0.10], [89.9, 0.13], [91.6, 0.11], [93.1, 0.13], [94.2, 0.09]]) touch(t, 140, 76, 0.085, g, 0.35 + 0.3 * r());
    // the eyes open
    chime(97.6, 71, 2.2, 0.036, 0.35); chime(98.1, 78, 2.2, 0.028, 0.65);
    // the womb tightens: a low swell under each wave, felt more than heard
    { let p = 0, q = 0; for (let i = Math.floor(108.6 * sr); i < 122.2 * sr; i++) { const t = i / sr, c = S.contraction(t); p += 55 / sr; q += 110.4 / sr; if (c < 1e-4) continue; const x = (Math.sin(TAU * p) * 0.050 + Math.sin(TAU * q) * 0.030 + Math.sin(TAU * q * 1.5) * 0.010) * c; wL[i] += x; wR[i] += x; } }
    // out, into the light
    touch(E.out - 0.1, 150, 80, 0.24, 0.09); [53, 60, 65, 69, 72].forEach((m, i) => chime(E.out + 0.10 * i, m + 0, 2.8, 0.030, 0.25 + 0.125 * i));
    // three breaths: the only air in the film, dark and close
    for (const [t0, g] of [[E.breath, 1], [E.breath + 2.33, 0.7], [E.breath + 4.65, 0.45]]) for (const [a, d, f, h] of [[t0, 0.75, 720, 1], [t0 + 1.02, 0.95, 480, 0.7]]) { let x1 = 0, x2 = 0, x3 = 0, h1 = 0; const c = 1 - Math.exp(-TAU * f / sr), hp = 1 - Math.exp(-TAU * 200 / sr); put(a, d, 0.5, (t) => { const u = t / d; x1 += (r() * 2 - 1 - x1) * c; x2 += (x1 - x2) * c; x3 += (x2 - x3) * c; h1 += (x3 - h1) * hp; return (x3 - h1) * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 2) * 0.20 * g * h; }); }
    // the placenta lets go, the cord is clamped
    touch(E.plac0 + 0.3, 110, 66, 0.22, 0.07); touch(133.0, 260, 180, 0.03, 0.045);
    // a few notes to end on
    [[126.6, 72], [127.6, 69], [130.2, 72], [131.2, 74], [133.8, 72], [134.5, 77], [135.5, 76], [136.3, 72]].forEach(([t, m], i) => chime(t, m, 1.7, 0.034, 0.38 + 0.24 * (i % 2)));
    // a small dark room around these sounds only
    for (const [ch, taps] of [[wL, [0.071, 0.113, 0.173]], [wR, [0.083, 0.127, 0.161]]]) { const dry = ch.slice(); for (const s of taps) { const d = Math.floor(s * sr); let lp = 0; for (let i = d; i < n; i++) { lp += (dry[i - d] - lp) * 0.12; ch[i] += lp * 0.16; } } }
    for (let i = 0; i < n; i++) { L[i] += wL[i]; R[i] += wR[i]; }
  }
  // ---------- the heart: two soft knocks, with enough body to carry on a phone ----------
  if (want('heart')) { const knock = (t0, f, dur, g) => { let p = 0; const k0 = Math.floor(t0 * sr); for (let i = 0; i < dur * 7 * sr && k0 + i < n; i++) { const t = i / sr; p += f * (1 + 0.55 * Math.exp(-t / 0.028)) / sr; const e = Math.exp(-t / dur) * smooth(0, 0.009, t); const x = (Math.sin(TAU * p) + 0.62 * Math.sin(TAU * 2 * p + 0.4) * Math.exp(-t / (dur * 0.75)) + 0.34 * Math.sin(TAU * 3 * p + 0.9) * Math.exp(-t / (dur * 0.5)) + 0.13 * Math.sin(TAU * 4.5 * p) * Math.exp(-t / (dur * 0.35))) * e * g; L[k0 + i] += x; R[k0 + i] += x; } };
    beats().forEach((t, i) => { const g = 0.235 * heartLevel(t) * Math.min(1, 0.55 + 0.15 * i); if (g < 1e-3) return; knock(t, 62, 0.105, g); knock(t + 0.21, 78, 0.070, g * 0.62); }); }

  for (let i = 0; i < n; i++) { const t = i / sr, f = 2.75 * smooth(0, 0.6, t) * (1 - smooth(E.end - 1.6, E.end - 0.05, t)); L[i] = ease(L[i] * f); R[i] = ease(R[i] * f); }
  return { L, R, sr };
}
