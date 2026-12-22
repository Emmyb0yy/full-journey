// The story as pure numbers: what is published, when each thing happens in the
// film, how old and how big the embryo is at film second T, and the camera.
// No three.js and no DOM, so it can be checked in Node.
import { clamp, mix, smooth, smoother, add, sub, mul, dot, len, norm, cross, lerp3, rng, curve } from './maths.js';
export { clamp, mix, smooth, smoother, add, sub, mul, dot, len, norm, cross, lerp3, rng, curve };
export const TITLE = 'The full journey';

export const FACTS = {
  t2: 25.79, t4: 38.33, t8: 58.74, tM: 88.92, tSB: 99.02, tB: 109.92, // hours, medians in euploid embryos (2024)
  birthDays: 268,                    // ovulation to birth, median (Jukic 2013)
  doctorDays: 14,                    // the clinical count starts about two weeks earlier, at the last period
  eggShell: 0.157, blastocystCells: [50, 150],
  bpd: 94, inlet: [110, 130], cervix: 100, placenta: 220, cord: 550, // mm
};
// days after fertilization: length in mm (greatest length, then crown to rump)
export const SIZE = [[1, 0.112], [4, 0.115], [5, 0.13], [6, 0.17], [9, 0.20], [13, 0.22], [16, 0.45], [18, 1.2], [20, 2.0], [22, 2.7], [25, 3.5], [28, 4.6], [30, 5.0], [37, 8.5], [44, 13.5], [50, 19], [56, 30], [70, 54], [98, 116], [126, 164], [168, 232], [189, 251], [224, 293], [259, 330], [268, 340]];

export const E = { end: 138, c4a: 5.4, c4b: 6.8, c8a: 7.8, c8b: 9.6, c16a: 10.6, c16b: 12.0, comp0: 12.2, comp1: 14.6, c32a: 13.6, cav0: 16.2, cav1: 21.0, hatch0: 23.4, hatch1: 28.4, land: 31.2, sink0: 32.0, sink1: 36.6, bub0: 37.0, bub1: 41.5, streak0: 45.2, streak1: 50.4, fold0: 51.2, zip0: 53.4, zip1: 59.4, beat: 58.2, curl0: 59.6, body: 65.0, water: 112.6, lab0: 109, lab1: 114.6, move0: 114.8, out: 121.6, breath: 124.4, plac0: 129.4, plac1: 133.6 };

export const CHAPTERS = [
  { id: 'two', at: 0, name: 'Two cells', line: 'Day 2. The egg has split once. Each cell carries the whole plan.' },
  { id: 'eight', at: 5.0, name: 'Four, then eight', line: 'Days 2 and 3. Every split makes smaller cells. Nothing has grown yet.' },
  { id: 'morula', at: 10.4, name: 'The morula', line: 'Day 4. The cells press into one tight ball and drift towards the womb.' },
  { id: 'blast', at: 16.0, name: 'The blastocyst', line: 'Day 5. Fluid opens a hollow. The huddle at one side will become the baby.' },
  { id: 'hatch', at: 23.0, name: 'Out of the shell', line: 'Days 5 to 6. The shell splits and the embryo squeezes free.' },
  { id: 'implant', at: 29.0, name: 'Taking hold', line: 'Days 6 to 9. It lands on the lining of the womb and sinks all the way in.' },
  { id: 'bubbles', at: 37.0, name: 'Two bubbles', line: 'Days 9 to 13. A flat disc forms between two bubbles, the amnion and the yolk sac.' },
  { id: 'layers', at: 44.4, name: 'Three layers', line: 'Day 16. Cells dive through a groove and spread. Three layers will build every organ.' },
  { id: 'tube', at: 51.0, name: 'The brain begins', line: 'Days 18 to 24. The edges of a groove rise, meet, and zip shut into a tube.' },
  { id: 'beat', at: 58.0, name: 'First heartbeat', line: 'Day 22. The heart starts to beat. The embryo measures about 3 millimeters.' },
  { id: 'buds', at: 64.4, name: 'Buds and a tail', line: 'Weeks 4 to 5. Arms and legs start as buds. The tail will shrink away.' },
  { id: 'hands', at: 70.4, name: 'Hands and a face', line: 'Weeks 6 to 7. Paddles split into fingers. The eyes move to the front.' },
  { id: 'eightw', at: 77.0, name: 'Eight weeks', line: 'Three centimeters long. Every main organ has begun and the tail has gone.' },
  { id: 'cord', at: 82.4, name: 'Fed by the cord', line: 'Weeks 10 to 14. It stretches and turns. The placenta sends food and oxygen down the cord.' },
  { id: 'bones', at: 88.4, name: 'Bones and kicks', line: 'Weeks 14 to 21. Bones harden enough for an X-ray, and the first kicks are felt.' },
  { id: 'eyes', at: 94.6, name: 'Eyes open', line: 'Weeks 26 to 27. The eyelids, shut for months, open again.' },
  { id: 'turn', at: 101.0, name: 'Head down', line: 'Weeks 28 to 37. Fat rounds out the body, and most babies turn head down.' },
  { id: 'labour', at: 108.6, name: 'Labor', line: 'Week 38. The womb tightens in waves until the cervix opens to 10 centimeters.' },
  { id: 'birth', at: 114.8, name: 'Birth', line: 'Chin tucked, the head turns to fit the pelvis, then tips back and out.' },
  { id: 'breath', at: 123.2, name: 'First breath', line: 'Usually within 10 seconds. Air fills the lungs and the skin turns pink.' },
  { id: 'placenta', at: 128.8, name: 'The placenta', line: 'Its work done, it lets go of the womb and follows, usually within half an hour.' },
  { id: 'hello', at: 133.6, name: 'Hello', line: '268 days ago, this was one cell.' },
];
export function chapterAt(T) { let k = 0; for (let i = 0; i < CHAPTERS.length; i++) if (T >= CHAPTERS[i].at) k = i; return k; }

// ---------- age ----------
const AGE = [[0, FACTS.t2 / 24], [5.2, 1.3], [E.c4b, FACTS.t4 / 24], [E.c8b, FACTS.t8 / 24], [E.comp1, FACTS.tM / 24], [E.cav0 + 0.4, FACTS.tSB / 24], [E.cav1, FACTS.tB / 24], [E.hatch0, 4.9], [E.hatch1, 5.7], [E.land - 1.2, 6.05], [E.sink1, 8.95], [E.bub1, 12.8], [45, 15], [50.4, 17], [52, 18.5], [55, 20.5], [E.beat, 22], [61.5, 25], [E.body, 30], [69.6, 37], [73.2, 44], [76.0, 50], [79.4, 56], [84.2, 70], [89.2, 98], [92.8, 126], [96.6, 168], [98.8, 184], [100.2, 190], [103.6, 224], [107, 259], [110, 267], [114, 268], [E.end, 268]];
export const days = (T) => curve(AGE, T)[0];
/** Embryo length in mm: greatest length early, crown to rump later. Interpolated in the logarithm. */
const LS = SIZE.map(([d, l]) => [d, Math.log(l)]);
export const lengthAt = (d) => Math.exp(curve(LS, d)[0]);
/** The big counter: days until two weeks, then completed weeks. */
export function counter(T) { const d = days(T), D = Math.floor(d + 1e-6), w = Math.floor(D / 7), g = Math.floor((D + FACTS.doctorDays) / 7); return { d: D, w, doctor: g, big: d < 14 ? `Day ${D + 1}` : `${w} weeks`, small: 'since fertilization', dr: `${g} weeks by a doctor’s count` }; }

// ---------- which body stage is on screen ----------
export const KEYT = [[E.body, 0], [69.6, 1], [73.2, 2], [76.0, 3], [79.4, 4], [84.2, 5], [89.2, 6], [92.8, 7], [96.6, 8], [99.0, 9], [101.4, 9.15], [104.2, 10], [107.4, 11], [111, 12], [116.6, 12.05], [120.6, 13], [122.4, 13], [124.6, 14], [127.4, 14.05], [130.6, 15], [E.end, 15]];
export const bodyKey = (T) => curve(KEYT, T)[0];

// ---------- the world's unit: millimetres per unit, so the embryo stays about one unit long ----------
const UK = [[0, 0.1], [22, 0.1], [29, 0.14], [36, 0.22], [41, 0.27], [45, 0.38], [50, 0.74], [55, 2.05], [58, 2.8], [62, 3.7], [E.body, 5.0], [69.6, 8.5], [73.2, 13.5], [76, 19], [79.4, 30], [84.2, 54], [89.2, 116], [92.8, 164], [96.6, 232], [100, 252], [103.6, 293], [107.2, 330], [110, 340], [E.end, 340]].map(([t, u]) => [t, Math.log(u)]);
export const unit = (T) => Math.exp(curve(UK, T)[0]);

// ---------- pose of the whole baby: turn (about z), yaw (about its own long axis), position in units ----------
const turnK = [[E.body, 0], [69, 0.10], [72.5, 0.85], [77.0, 0.75], [80.4, 0.40], [84.2, -0.10], [90, 0.16], [96.6, 0.0], [101.4, 0.05], [106.6, Math.PI * 0.93], [109, Math.PI], [116.8, Math.PI], [121.4, Math.PI * 1.56], [123.0, Math.PI * 1.80], [125.2, Math.PI * 2], [E.end, Math.PI * 2]];
const yawK = [[E.body, 0], [107.6, 0], [111.0, 1.25], [114.8, 1.25], [118.4, 0.0], [121.0, 0], [122.4, 0.5], [124.6, 0], [E.end, 0]];
export const turn = (T) => curve(turnK, T)[0]; export const yaw = (T) => curve(yawK, T)[0];
// the path of birth, for the middle of the body, in units (340 mm): down, then forward under the arch
const pathK = [[0, 0, 0, 0], [E.move0, 0, 0, 0], [116.6, -0.035, -0.10, 0], [118.6, -0.06, -0.33, 0], [120.2, 0.02, -0.62, 0], [121.6, 0.42, -0.94, 0], [123.0, 1.05, -1.10, 0], [124.6, 1.65, -1.12, 0], [E.end, 1.75, -1.12, 0]];
export const place = (T) => curve(pathK, T);

// ---------- heart ----------
/** 0..1 through one beat, and how hard it squeezes. Beats are drawn slower than life while the camera is close. */
export const beatRate = (T) => mix(1.35, 2.0, smooth(E.beat, 72, T));
export function pulse(T) { if (T < E.beat) return 0; const p = ((T - E.beat) * 1.35) % 1; return smooth(0, 0.12, p) * (1 - smooth(0.14, 0.52, p)); }
/** Labour: 0..1 tightening of the womb, in waves. */
export const contraction = (T) => { if (T < 108.8 || T > 123) return 0; const p = ((T - 108.8) / 2.0) % 1; return Math.pow(Math.sin(Math.PI * p), 2) * smooth(108.8, 111, T) * (1 - smooth(120.6, 122, T)); };
export const cervix = (T) => 10 * smoother(E.lab0, E.lab1, T); // centimetres

// ---------- the camera ----------
// t, target, distance (units), azimuth, elevation, roll (deg), fov, blur, focus factor.
// Azimuth 0 looks from +Z.
const at = (x, y, z) => () => [x, y, z];
export const KEYS = [];
export function setCamera(rows) { KEYS.length = 0; for (const r of rows) KEYS.push({ t: r[0], g: typeof r[1] === 'function' ? r[1] : at(...r[1]), d: r[2], az: r[3], el: r[4], roll: r[5] || 0, fov: r[6] || 36, blur: r[7] ?? 0.016, fo: r[8] || 1 }); }
const withBaby = (x, y, z) => (T) => add(place(T), [x, y, z]);
setCamera([
  [0.0, [0, 0, 0], 3.25, -12, -7, 0, 36, 0.016],
  [4.4, [0, 0, 0], 2.7, 14, 10, 3, 36, 0.018],
  [7.2, [0, 0.05, 0], 2.35, 62, 34, 8, 40, 0.020],
  [9.8, [0, 0, 0], 2.3, 118, -22, -6, 42, 0.020],
  [13.0, [0, -0.05, 0], 2.9, 170, -14, 0, 38, 0.018],
  [15.6, [0, 0, 0], 2.3, 205, 8, 4, 38, 0.018],
  [17.8, [0, 0, 0], 1.75, 238, 18, 0, 44, 0.018],
  [20.0, [0.30, 0.02, 0], 0.60, 264, 6, -14, 66, 0.005, 1.0],   // inside the hollow
  [21.9, [0.32, 0, 0], 0.62, 284, -6, -6, 66, 0.005, 1.0],
  [24.4, [0.10, 0, 0], 3.1, 340, 10, 0, 38, 0.016],
  [27.6, [0.35, 0, 0], 3.0, 372, 18, -8, 38, 0.018],
  [30.4, [0, 0.1, 0], 3.1, 398, -20, 0, 40, 0.018],
  [33.0, [0, 0.12, 0], 2.7, 376, -20, -4, 38, 0.016],
  [35.8, [0, 0.0, 0], 2.6, 362, -4, 0, 38, 0.013],
  [39.0, [0, -0.12, 0], 2.5, 359, 2, 0, 36, 0.013],
  [42.4, [0, -0.05, 0], 1.9, 352, 14, 0, 38, 0.014],
  [45.4, [0, 0, 0], 2.1, 334, 52, 14, 36, 0.016],
  [47.6, [0, -0.02, 0], 1.02, 298, 24, 6, 42, 0.014],
  [50.0, [0.05, -0.03, 0], 1.0, 268, 15, 0, 42, 0.012],
  [52.6, [0, 0, 0], 1.75, 236, 44, -10, 38, 0.016],
  [55.4, [0, 0.0, 0], 1.45, 262, 34, -4, 40, 0.014],
  [58.2, [0, 0, 0], 2.1, 318, 16, 4, 36, 0.016],
  [61.4, [0.06, -0.04, 0], 1.45, 352, 2, 4, 36, 0.018],
  [65.0, [0, 0, 0], 2.6, 374, 4, 0, 34, 0.015],
  [68.6, [0, 0, 0], 2.15, 380, 8, 4, 34, 0.015],
  [71.6, [0.08, 0.02, 0], 1.60, 384, -6, 0, 36, 0.016],
  [75.0, [0.14, 0.02, 0], 1.10, 380, -8, -4, 36, 0.016],
  [78.4, [0, 0, 0], 2.3, 414, 0, 0, 34, 0.015],
  [81.6, [0, 0, 0], 2.45, 392, 12, 4, 34, 0.015],
  [85.6, [0, -0.02, 0], 3.3, 356, 20, 0, 36, 0.014],
  [89.4, [0, 0, 0], 2.5, 392, -12, -4, 36, 0.016],
  [92.8, [0.05, 0.08, 0], 2.1, 424, -4, 4, 36, 0.018],
  [96.0, [0.12, 0.22, 0], 1.40, 432, -4, 6, 34, 0.018],
  [99.4, [0.14, 0.25, 0.0], 0.98, 426, -4, 0, 34, 0.020],
  [101.6, [0.10, 0.18, 0], 1.7, 424, 4, -6, 34, 0.020],
  [105.0, [0, 0, 0], 2.5, 386, 6, 0, 34, 0.013],
  [108.8, [0, -0.05, 0], 3.0, 366, 2, 0, 34, 0.013],
  [111.6, [0, -0.46, 0], 1.9, 392, 44, 0, 40, 0.017],
  [114.0, [0, -0.40, 0], 2.2, 378, 30, 0, 38, 0.015],
  [116.8, [0.0, -0.45, 0], 3.1, 360, 3, 0, 34, 0.012],
  [119.6, [0.05, -0.62, 0], 2.9, 366, 1, 0, 34, 0.012],
  [122.0, withBaby(-0.15, 0.05, 0), 3.0, 396, 6, 0, 34, 0.013],
  [124.6, withBaby(0.10, 0.10, 0), 2.2, 442, 16, 0, 34, 0.017],
  [127.4, withBaby(0.12, 0.16, 0), 1.75, 452, 14, 0, 34, 0.019],
  [130.6, withBaby(-0.7, 0.35, 0), 4.0, 400, 12, 0, 36, 0.011],
  [132.8, withBaby(-0.4, 0.25, 0), 3.4, 414, 13, 0, 36, 0.012],
  [135.4, withBaby(0.12, 0.22, 0), 1.42, 446, 12, 0, 34, 0.013],
  [138.0, withBaby(0.12, 0.26, 0), 1.16, 450, 9, 0, 34, 0.014],
]);
function rawCam(T) {
  const n = KEYS.length; let i = 0; while (i < n - 2 && T > KEYS[i + 1].t) i++; const a = KEYS[i], b = KEYS[i + 1], u = clamp((T - a.t) / (b.t - a.t));
  const ld = mix(Math.log(a.d), Math.log(b.d), u); return { g: lerp3(a.g(T), b.g(T), u), ld, az: mix(a.az, b.az, u), el: mix(a.el, b.el, u), roll: mix(a.roll, b.roll, u), fov: mix(a.fov, b.fov, u), blur: mix(a.blur, b.blur, u), fo: mix(a.fo, b.fo, u) };
}
/** Smoothed camera at film second T: a gaussian over the raw path, so no corner is ever seen. */
export function camera(T) {
  const S = 0.80, N = 12; let W = 0; const o = { ld: 0, az: 0, el: 0, roll: 0, fov: 0, blur: 0, fo: 0 }, g = [0, 0, 0];
  for (let k = -N; k <= N; k++) { const dt = (k / N) * 2.2 * S, r = rawCam(clamp(T + dt, 0, E.end)), w = Math.exp(-0.5 * (dt / S) * (dt / S)); W += w; for (const q in o) o[q] += r[q] * w; for (let c = 0; c < 3; c++) g[c] += r.g[c] * w; }
  for (const q in o) o[q] /= W; return { target: [g[0] / W, g[1] / W, g[2] / W], dist: Math.exp(o.ld), az: o.az, el: o.el, roll: o.roll, fov: o.fov, blur: o.blur, fo: o.fo };
}
export function frame(c) {
  const az = c.az * Math.PI / 180, el = c.el * Math.PI / 180, ro = c.roll * Math.PI / 180; const back = [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)]; const right0 = [Math.cos(az), 0, -Math.sin(az)], up0 = cross(back, right0), cr = Math.cos(ro), sr = Math.sin(ro);
  const right = add([right0[0] * cr, right0[1] * cr, right0[2] * cr], up0, sr), up = add([up0[0] * cr, up0[1] * cr, up0[2] * cr], right0, -sr); return { pos: add(c.target, back, c.dist), right, up, fwd: [-back[0], -back[1], -back[2]] };
}

// ---------- the scale bar ----------
const NICE = []; for (let e = 3; e >= -3; e--) for (const m of [5, 2, 1]) NICE.push(m * Math.pow(10, e));
/** A round length whose drawn width lands near the wanted width. mmPerPx at the focus. */
export function scaleBar(mmPerPx, wantPx) { let best = NICE[0]; for (const v of NICE) if (v / mmPerPx <= wantPx * 1.35) { best = v; break; } const s = (v, n) => `${+v.toPrecision(3)} ${n}${+v.toPrecision(3) === 1 ? '' : 's'}`; const label = best >= 10 ? s(best / 10, 'centimeter') : best >= 1 ? s(best, 'millimeter') : s(best * 1000, 'micrometer'); return { mm: best, px: best / mmPerPx, label }; }
