// From two cells to a blastocyst. The cells are pushed about by a small force
// model once, at load; after that every moment of the film just reads the
// recording. Each cell is then drawn as a ball cut flat where it meets its
// neighbours, the shell, or the hollow. Lengths are tenths of a millimetre.
import { E, clamp, mix, smooth, smoother, add, sub, mul, dot, len, norm, cross, rng } from './story.js';
export const ZI = 0.615, ZO = 0.785;             // the shell, inside and out, as the last film left it
const R0 = 0.555;                                 // the egg
export const ICM = [1, 0, 0];                     // side where the inner cells gather
export const EXIT = norm([0.30, 0.94, 0.12]);     // where the shell gives way
const STEP = 1 / 30, T1 = 29;
export const outerR = (T) => mix(mix(0.585, 0.60, smooth(E.comp0, E.comp1, T)), 0.70, smooth(E.cav0, E.cav1, T)) + 0.10 * smooth(E.cav1 - 0.5, E.hatch0 + 1, T);
export const shellIn = (T) => Math.max(ZI, outerR(T) + 0.012), shellOut = (T) => { const a = shellIn(T); return Math.cbrt(a ** 3 + (ZO ** 3 - ZI ** 3)); };
export const cavity = (T) => { const c = smoother(E.cav0, E.cav1 + 1, T), R = outerR(T); return { r: (R - 0.075) * Math.cbrt(c) * 0.97, c: mul(ICM, -0.055 * R / 0.7 * (1 - 0.6 * c) - 0.10 * (1 - c)) }; };

function simulate() {
  const r = rng(11), cells = [{ x: [0.27, 0.02, 0], rt: R0 / Math.cbrt(2), r: R0 / Math.cbrt(2), gen: 1, born: -9, ax: [0, 1, 0.1] }, { x: [-0.27, -0.02, 0], rt: R0 / Math.cbrt(2), r: R0 / Math.cbrt(2), gen: 1, born: -9, ax: [0, 0.15, 1] }];
  const plan = []; const rec = []; const divide = (i, t) => plan.push([t, i]);
  divide(0, E.c4a); divide(1, E.c4a + 0.7);
  const n = Math.ceil(T1 / STEP); let next = 0; const typ = [];
  for (let k = 0; k <= n; k++) {
    const T = k * STEP;
    if (cells.length === 4 && next === 0 && T > E.c8a - 0.02) { next = 1; for (let i = 0; i < 4; i++) divide(i, E.c8a + i * 0.42); }
    if (cells.length === 8 && next === 1 && T > E.c16a - 0.02) { next = 2; for (let i = 0; i < 8; i++) divide(i, E.c16a + i * 0.19 + r() * 0.05); }
    if (cells.length === 16 && next === 2 && T > E.c32a - 0.02) { next = 3; for (let i = 0; i < 16; i++) divide(i, E.c32a + r() * 1.6); }
    if (cells.length === 32 && next === 3 && T > 15.9) { next = 4; const o = cells.map((c, i) => [dot(c.x, ICM) * 0.9 - 0.75 * Math.abs(len(c.x) - 0.25), i]).sort((a, b) => b[0] - a[0]); cells.forEach((c) => { c.te = true; }); for (let i = 0; i < 9; i++) cells[o[i][1]].te = false; for (let i = 0; i < 32; i++) divide(i, 16.4 + r() * 2.4); }
    if (next === 4 && cells.length === 64 && T > 23) { next = 5; for (let i = 0; i < 64; i++) if (cells[i].te && r() < 0.45) divide(i, 24 + r() * 4); }
    for (const p of plan) if (!p[2] && T >= p[0]) { p[2] = 1; const c = cells[p[1]]; let a = c.ax || norm([r() - 0.5, r() - 0.5, r() - 0.5]); c.ax = null; if (c.te) { const nn = norm(c.x); a = norm(sub(a, mul(nn, dot(a, nn)))); } a = norm(a); const d = { ...c, x: add(c.x, a, 0.012), born: T, te: c.te }; c.x = add(c.x, a, -0.012); c.rt = d.rt = c.rt / Math.cbrt(2); c.div = d.div = T; cells.push(d); }
    const N = cells.length, R = outerR(T), comp = smooth(E.comp0, E.comp1, T), cav = cavity(T);
    for (let it = 0; it < 2; it++) { const F = cells.map(() => [0, 0, 0]);
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const a = cells[i], b = cells[j], d = sub(b.x, a.x), L = len(d) || 1e-5; const w = (a.r + b.r) * mix(0.90, 0.78, comp) * (a.te && b.te ? 1.35 : 1); if (L < w) { const f = (w - L) * 0.5; const u = mul(d, 1 / L); F[i] = add(F[i], u, -f); F[j] = add(F[j], u, f); } }
      for (let i = 0; i < N; i++) { const c = cells[i]; const l = len(c.x) || 1e-5, u = mul(c.x, 1 / l); let f = F[i]; const lim = R - c.r * 0.86; if (l > lim) f = add(f, u, (lim - l) * 0.9); f = add(f, c.x, -0.05 - 0.10 * comp * (1 - smooth(E.cav0, E.cav0 + 2, T)));
        if (c.te) { const g = smooth(E.cav0 - 0.3, E.cav0 + 2.4, T); f = add(f, u, (R - 0.05 - l) * 0.7 * g); } else if (c.te === false) { const g = smooth(E.cav0 - 0.3, E.cav0 + 2.5, T), goal = mul(ICM, R - 0.20); f = add(f, sub(goal, c.x), 0.11 * g); const cd = sub(c.x, cav.c), cl = len(cd) || 1e-5, need = cav.r + c.r * 0.55; if (cl < need) f = add(f, cd, (need - cl) / cl * 0.6 * g); }
        const slow = c.div !== undefined && T - c.div < 0.9 ? 0.5 : 0.34; c.x = add(c.x, f, slow * 0.42); } }
    for (const c of cells) { const s = c.div === undefined ? 1 : smooth(0, 1.1, T - c.div); c.r = mix(c.rt * Math.cbrt(2), c.rt, s); if (c.div === undefined) c.r = c.rt; }
    if (k % 2 === 0) { const f = new Float32Array(N * 4); cells.forEach((c, i) => { f[i * 4] = c.x[0]; f[i * 4 + 1] = c.x[1]; f[i * 4 + 2] = c.x[2]; f[i * 4 + 3] = c.r; }); rec.push(f); }
  }
  return { rec, dt: STEP * 2, te: cells.map((c) => c.te !== false), born: cells.map((c) => c.born), N: cells.length };
}

export function icosphere(level) { const t = (1 + Math.sqrt(5)) / 2; let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm); let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]; for (let l = 0; l < level; l++) { const m = new Map(), mid = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; if (!m.has(k)) { m.set(k, V.length); V.push(norm(add(V[a], V[b]))); } return m.get(k); }; const G = []; for (const [a, b, c] of F) { const x = mid(a, b), y = mid(b, c), z = mid(c, a); G.push([a, x, z], [b, y, x], [c, z, y], [x, y, z]); } F = G; } return { V, F }; }

/** How far out of the shell: 0 to 1. */
export const hatched = (T) => smoother(E.hatch0 + 0.6, E.hatch1, T);
/** Squeeze through the gap: an equal-volume map from a ball to two lobes and a neck. */
function warp(T) {
  const h = hatched(T), R = outerR(T); if (h <= 0.0005) return { f: null, mid: 0 };
  const zi = shellIn(T), r1 = R * Math.cbrt(1 - h), r2 = R * Math.cbrt(h), c1 = Math.max(0, zi - r1 - 0.01) * smooth(0, 0.5, h), c2 = zi + 0.06 + r2 * mix(0.35, 0.96, h), neck = mix(0.16, 0.42, smooth(0, 0.35, h)) * (1 - smooth(0.86, 1, h)) * R / 0.8;
  const N = 96, x0 = c1 - r1 - 0.01, x1 = c2 + r2 + 0.01, P = [], C = [0]; for (let i = 0; i <= N; i++) { const x = mix(x0, x1, i / N), a = r1 * r1 - (x - c1) ** 2, b = r2 * r2 - (x - c2) ** 2; let q = Math.max(Math.sqrt(Math.max(0, a)), Math.sqrt(Math.max(0, b))); if (x > c1 && x < c2) q = Math.max(q, Math.min(neck, Math.max(r1, r2))); P.push(q); if (i) C.push(C[i - 1] + (P[i] ** 2 + P[i - 1] ** 2) / 2); }
  for (let s = 0; s < 3; s++) { const Q = P.slice(); for (let i = 1; i < N; i++) P[i] = (Q[i - 1] + 2 * Q[i] + Q[i + 1]) / 4; }
  const tot = C[N], mid = (() => { let m = 0, w = 0; for (let i = 0; i <= N; i++) { const x = mix(x0, x1, i / N); m += x * P[i] ** 2; w += P[i] ** 2; } return m / w; })();
  return { mid, f(p, out) { const a = clamp(dot(p, EXIT) / R, -1, 1), v = (a + 1) ** 2 * (2 - a) / 4 * tot; let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (C[m] <= v) lo = m; else hi = m; } const u = (v - C[lo]) / (C[hi] - C[lo] || 1), x = mix(x0, x1, (lo + u) / N), pr = mix(P[lo], P[hi], u), rs = R * Math.sqrt(Math.max(1e-4, 1 - a * a)), k = Math.min(pr / rs, 2.2); const ax = dot(p, EXIT); for (let c = 0; c < 3; c++) out[c] = EXIT[c] * x + (p[c] - EXIT[c] * ax) * k; return out; } };
}

export function createCells(fine = 3) {
  const S = simulate(), big = icosphere(4), small = icosphere(fine), N = S.N; const mesh = (i) => (i < 8 ? big : small);
  let nv = 0, nf = 0; const off = [], foff = []; for (let i = 0; i < N; i++) { off.push(nv); foff.push(nf); nv += mesh(i).V.length; nf += mesh(i).F.length; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), cen = new Float32Array(nv * 4), kind = new Float32Array(nv * 2), idx = new Uint32Array(nf * 3); const r = rng(5);
  for (let i = 0; i < N; i++) { const q = r(); for (let v = 0; v < mesh(i).V.length; v++) { kind[(off[i] + v) * 2] = S.te[i] ? 1 : 0; kind[(off[i] + v) * 2 + 1] = q; } }
  const out = [0, 0, 0];
  function pose(T, eye) {
    const x = clamp(T / S.dt, 0, S.rec.length - 1), k = Math.min(S.rec.length - 2, Math.floor(x)), u = x - k, A = S.rec[k], B = S.rec[k + 1], n = A.length / 4; const c = []; for (let i = 0; i < n; i++) c.push([mix(A[i * 4], B[i * 4], u), mix(A[i * 4 + 1], B[i * 4 + 1], u), mix(A[i * 4 + 2], B[i * 4 + 2], u), mix(A[i * 4 + 3], B[i * 4 + 3], u)]);
    const comp = smooth(E.comp0, E.comp1, T), R = outerR(T), cav = cavity(T), hol = smooth(E.cav0, E.cav0 + 0.8, T), W = warp(T), gap = mix(0.007, 0.0025, comp), ks = mix(0.030, 0.014, comp);
    const grow = 1 + 0.34 * comp + 0.9 * smooth(E.cav0, E.cav1, T); const Rm = mix(R, R * 0.985, comp);
    for (let i = 0; i < n; i++) { const m = mesh(i), a = c[i], te = S.te[i], ri = a[3] * (te ? grow : 1 + 0.30 * comp), nb = []; for (let j = 0; j < n; j++) if (j !== i) { const b = c[j], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); const rj = b[3] * (S.te[j] ? grow : 1 + 0.30 * comp); if (L > ri + rj + 0.03 || L < 1e-6) continue; nb.push([dx / L, dy / L, dz / L, Math.max(-0.02, (L * L + a[3] ** 2 - b[3] ** 2) / (2 * L) - gap)]); }
      const a2 = a[0] ** 2 + a[1] ** 2 + a[2] ** 2, cx = a[0] - cav.c[0], cy = a[1] - cav.c[1], cz = a[2] - cav.c[2], cc = cx * cx + cy * cy + cz * cz - cav.r * cav.r;
      for (let v = 0; v < m.V.length; v++) { const d = m.V[v], o = off[i] + v; let t = ri; const soft = (h) => { const q = Math.max(ks - Math.abs(t - h), 0) / ks; t = Math.min(t, h) - q * q * ks * 0.25; };
        { const b = d[0] * a[0] + d[1] * a[1] + d[2] * a[2], h = b * b - a2 + Rm * Rm; soft(h > 0 ? Math.max(0.004, -b + Math.sqrt(h)) : 0.004); }
        for (const q of nb) { const f = d[0] * q[0] + d[1] * q[1] + d[2] * q[2]; if (f > 0.02) { const h = q[3] / f; if (h < t + ks) soft(h); } }
        if (hol > 0 && cc > 0) { const b = d[0] * cx + d[1] * cy + d[2] * cz, h = b * b - cc; if (b < 0 && h > 0) { const s = Math.max(0.006, -b - Math.sqrt(h)); if (s < t + ks) soft(s); } }
        t = Math.max(t, 0.002); out[0] = a[0] + d[0] * t; out[1] = a[1] + d[1] * t; out[2] = a[2] + d[2] * t; if (W.f) W.f(out, out); pos[o * 3] = out[0]; pos[o * 3 + 1] = out[1]; pos[o * 3 + 2] = out[2]; }
      const cw = [a[0], a[1], a[2]]; if (W.f) W.f(cw, cw); const nr = a[3] * (i < 8 && n < 9 ? 0.36 : 0.42); for (let v = 0; v < m.V.length; v++) { const o = (off[i] + v) * 4; cen[o] = cw[0]; cen[o + 1] = cw[1]; cen[o + 2] = cw[2]; cen[o + 3] = nr * (te && hol > 0 ? 0.62 : 1); } a[4] = (cw[0] - eye[0]) ** 2 + (cw[1] - eye[1]) ** 2 + (cw[2] - eye[2]) ** 2; }
    // far cells first, so clear ones can sit in front of them
    const ord = c.map((q, i) => i).sort((p, q) => S.te[p] - S.te[q] || c[q][4] - c[p][4]); let w = 0; nor.fill(0);
    for (const i of ord) { const F = mesh(i).F, o = off[i]; for (let f = 0; f < F.length; f++) { const a = o + F[f][0], b = o + F[f][1], d = o + F[f][2]; idx[w++] = a; idx[w++] = b; idx[w++] = d; const ax = pos[b * 3] - pos[a * 3], ay = pos[b * 3 + 1] - pos[a * 3 + 1], az = pos[b * 3 + 2] - pos[a * 3 + 2], bx = pos[d * 3] - pos[a * 3], by = pos[d * 3 + 1] - pos[a * 3 + 1], bz = pos[d * 3 + 2] - pos[a * 3 + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; for (const q of [a, b, d]) { nor[q * 3] += nx; nor[q * 3 + 1] += ny; nor[q * 3 + 2] += nz; } } }
    return { count: w, n, mid: W.mid };
  }
  return { pos, nor, cen, kind, idx, pose, N, S };
}
