// Weeks three and four: a flat disc whose edges rise, zip into a tube and curl.
// A sheet of points, worked out fresh for every moment, that lands exactly on
// the skin of the first body stage, so the hand-over cannot be seen.
// Here x runs from tail (-) to head (+), y is the back, z is the left side.
import { E, clamp, mix, smooth, smoother, add, sub, mul, dot, len, norm, cross } from './story.js';
export const NU = 132, NV = 84;
/** land: { sdf, path } of the first body stage in sheet axes, normalised to length 1. */
export function createEarly() {
  const n = (NU + 1) * (NV + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), inf = new Float32Array(n * 4), idx = new Uint32Array(NU * NV * 6); let w = 0;
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + 1, c = a + NV + 1, d = c + 1; idx.set([a, b, c, b, d, c], w); w += 6; }
  let D = null, Dn = null;
  /** Shoot from the middle of the body outwards to its skin. */
  function setLanding(sdf, grad, path) {
    D = new Float32Array(n * 3); Dn = new Float32Array(n * 3); const M = 400, L = [0]; const pt = (a) => { const x = clamp(a) * (path.length - 1), i = Math.min(path.length - 2, Math.floor(x)); const u = x - i; const P = (k) => path[clamp(k, 0, path.length - 1)]; const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2); return [0, 1, 2].map((c) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * u + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * u * u + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * u * u * u)); };
    const pts = []; for (let i = 0; i <= M; i++) { pts.push(pt(i / M)); if (i) L.push(L[i - 1] + len(sub(pts[i], pts[i - 1]))); }
    const by = (s) => { const t = s * L[M]; let lo = 0, hi = M; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m] <= t) lo = m; else hi = m; } return pt((lo + (t - L[lo]) / (L[hi] - L[lo] || 1)) / M); };
    const g = [0, 0, 0, 0];
    for (let i = 0; i <= NU; i++) { const a = i / NU, e = 0.06, s = clamp((a - e) / (1 - 2 * e)), c = by(s), t = norm(sub(by(Math.min(1, s + 0.02)), by(Math.max(0, s - 0.02)))), dor = norm([-t[1], t[0], 0]); const tip = a < e ? -(1 - a / e) : a > 1 - e ? (a - 1 + e) / e : 0, ta = tip * Math.PI / 2 * 0.985;
      for (let j = 0; j <= NV; j++) { const v = j / NV * 2 - 1, ph = v * Math.PI, dir = norm(add(add(mul(t, Math.sin(ta)), dor, Math.cos(ta) * Math.cos(ph)), [0, 0, 1], Math.cos(ta) * Math.sin(ph))); let r = 0.004, q = add(c, dir, r); for (let k = 0; k < 90; k++) { const d = sdf(...q); if (d > -4e-4) break; r += Math.max(-d * 0.8, 5e-4); q = add(c, dir, r); } grad(q, g); const o = (i * (NV + 1) + j) * 3; D.set(q, o); Dn.set(g.slice(0, 3), o); } }
    for (let it = 0; it < 3; it++) { const A = D.slice(), B = Dn.slice(), R = NV + 1; for (let i = 1; i < NU; i++) for (let j = 0; j <= NV; j++) { const a = (i - 1) * R + j, b = (i + 1) * R + j, c = i * R + (j ? j - 1 : NV - 1), d = i * R + (j < NV ? j + 1 : 1), o = i * R + j; for (let k = 0; k < 3; k++) { D[o * 3 + k] = 0.5 * A[o * 3 + k] + 0.125 * (A[a * 3 + k] + A[b * 3 + k] + A[c * 3 + k] + A[d * 3 + k]); Dn[o * 3 + k] = 0.5 * B[o * 3 + k] + 0.125 * (B[a * 3 + k] + B[b * 3 + k] + B[c * 3 + k] + B[d * 3 + k]); } } }
  }
  /** T: film second. */
  function pose(T) {
    const f0 = smoother(E.fold0 - 0.4, E.zip0 + 1.0, T), curl = smoother(E.zip0 + 1.8, E.body - 1.4, T), bend = smoother(E.curl0, E.body - 0.6, T), land = D ? smoother(E.body - 3.4, E.body - 0.15, T) : 0; const long = mix(0.30, 0.17, smooth(E.fold0, E.zip1, T));
    const brain = smooth(E.zip0, E.zip1, T); const P = [], TH = []; { let x = 0, y = 0; const total = bend * 3.3; for (let i = 0; i <= NU; i++) { const s = i / NU, th = total * (0.42 - s) * (1 + 0.25 * Math.sin(Math.PI * s)); TH.push(th); P.push([x, y]); x += Math.cos(th) / NU; y += Math.sin(th) / NU; } let cx = 0, cy = 0; for (const p of P) { cx += p[0]; cy += p[1]; } cx /= P.length; cy /= P.length; for (const p of P) { p[0] -= cx; p[1] -= cy; } }
    for (let i = 0; i <= NU; i++) { const s = i / NU, x = s * 2 - 1, th = TH[i], tx = Math.cos(th), ty = Math.sin(th), nx = -ty, ny = tx;
      const pear = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x), 2.4)), 0.5) * (1 + 0.24 * x) * (1 - 0.10 * smooth(0.0, 0.7, brain) * Math.exp(-sq((x - 0.1) / 0.35))); const hw = Math.max(0.002, long * pear);
      // the zip: closes from the neck both ways
      const zc = 0.62, zt = E.zip0 + (s > zc ? (s - zc) / 0.38 * 4.6 : (zc - s) / 0.62 * 5.6), z = smooth(zt - 1.0, zt + 0.5, T); const head = smooth(0.60, 0.92, s); const v0 = mix(mix(0.30, 0.44, head), 0.035, z), hgt = f0 * (0.050 + 0.040 * head) * (1 - 0.72 * smooth(0.6, 1, z)), dep = f0 * (0.030 + 0.010 * head) * (1 - z); const streak = 0.020 * smooth(E.streak0, E.streak0 + 1.5, T) * (1 - smooth(E.fold0 - 0.4, E.fold0 + 1.6, T)) * smooth(0.55, 0.42, s) * smooth(0.0, 0.10, s);
      const c = curl * 0.97, som = smooth(E.fold0 + 1.6, E.zip1, T); const ends = Math.min(1, hw / (long * 0.55));
      for (let j = 0; j <= NV; j++) { const v = j / NV * 2 - 1, av = Math.abs(v); const ang = Math.PI * v * c; let lat, dn; if (c < 1e-3) { lat = hw * v; dn = 0; } else { const r = hw / (Math.PI * c) * mix(1, 1.75, c); lat = r * Math.sin(ang); dn = -r * (1 - Math.cos(ang)); }
        let h = hgt * ends * (Math.exp(-sq((av - v0) / (0.10 + 0.06 * head))) + 0.0) - dep * ends * Math.exp(-sq(av / Math.max(0.05, v0 * 0.72))) - streak * Math.exp(-sq(av / 0.075)); h += 0.024 * brain * head * z * (1 + 0.55 * Math.cos((s - 0.62) * 40)) * Math.exp(-sq(av / 0.26));
        // pairs of blocks beside the tube, added from neck to tail
        const k = (0.60 - s) * 34; const on = som * smooth(0, 1.2, k) * smooth(0, 1.5, som * 20 - k + 0.5); h += 0.010 * on * Math.pow(0.5 + 0.5 * Math.cos(k * 6.2832), 0.8) * Math.exp(-sq((av - 0.24) / 0.10)); h += 0.03 * (1 - curl) * (1 - av * av) * (1 - f0) * 0.6;
        const o = i * (NV + 1) + j, cs = Math.cos(ang), sn = Math.sin(ang); const y = dn + h * cs, l = lat + h * sn; pos[o * 3] = P[i][0] + nx * y; pos[o * 3 + 1] = P[i][1] + ny * y; pos[o * 3 + 2] = l; inf[o * 4] = s; inf[o * 4 + 1] = v; inf[o * 4 + 2] = z; inf[o * 4 + 3] = Math.max(0, 1 - ends); } }
    if (land > 0) for (let q = 0; q < n * 3; q++) pos[q] = mix(pos[q], D[q], land);
    nor.fill(0); for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3; const ax = pos[b] - pos[a], ay = pos[b + 1] - pos[a + 1], az = pos[b + 2] - pos[a + 2], bx = pos[c] - pos[a], by = pos[c + 1] - pos[a + 1], bz = pos[c + 2] - pos[a + 2]; const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; for (const k of [a, b, c]) { nor[k] += nx; nor[k + 1] += ny; nor[k + 2] += nz; } }
    if (curl > 0.5) for (let i = 0; i <= NU; i++) { const a = i * (NV + 1) * 3, b = a + NV * 3; for (let c = 0; c < 3; c++) { const m = nor[a + c] + nor[b + c], k = smooth(0.5, 1, curl); nor[a + c] = mix(nor[a + c], m, k); nor[b + c] = mix(nor[b + c], m, k); } }
    for (let q = 0; q < n; q++) { const l = Math.hypot(nor[q * 3], nor[q * 3 + 1], nor[q * 3 + 2]) || 1; for (let c = 0; c < 3; c++) nor[q * 3 + c] = land > 0 ? mix(nor[q * 3 + c] / l, Dn[q * 3 + c], land) : nor[q * 3 + c] / l; }
    // the front of the young chest, where the heart sits
    const hi = Math.round(0.74 * NU), th = TH[hi], hr = 0.10; return { heart: [P[hi][0] + Math.sin(th) * hr, P[hi][1] - Math.cos(th) * hr, 0], dir: th, land };
  }
  const sq = (x) => x * x;
  return { pos, nor, inf, idx, n, pose, setLanding };
}
