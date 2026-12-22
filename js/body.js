// The body as a formula. body(P) turns a set of proportions into one smooth
// signed distance function: a curled trunk, a head with a face, two arms with
// hands and fingers, two legs with feet and toes, and a tail that comes and
// goes. Every part also carries a frame, so a point on one stage can be
// carried to the same place on another. x is the belly side, y is up towards
// the head, z is the baby's left.
import { clamp, mix, add, sub, mul, dot, len, norm, cross } from './maths.js';

const smin = (a, b, k) => { if (k <= 0) return a < b ? a : b; const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const rad = Math.PI / 180;
// value along five evenly spaced controls, smooth
function ctl(v, s) { const x = clamp(s) * (v.length - 1), i = Math.min(v.length - 2, Math.floor(x)), u = x - i; const p = v[Math.max(0, i - 1)], a = v[i], b = v[i + 1], q = v[Math.min(v.length - 1, i + 2)]; const m0 = (b - p) / 2, m1 = (q - a) / 2, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * b + (u3 - u2) * m1; }

const NS = 28;
export function body(P) {
  // ---------- spine ----------
  const S = [[0, 0, 0]], TH = [];
  for (let i = 0; i <= NS; i++) TH.push(ctl(P.th, i / NS) * rad);
  for (let i = 0; i < NS; i++) { const t = (TH[i] + TH[i + 1]) / 2; S.push([S[i][0] + Math.sin(t) / NS, S[i][1] + Math.cos(t) / NS, 0]); }
  const SX = TH.map(Math.sin), SY = TH.map(Math.cos);
  const at = (s) => { const x = clamp(s) * NS, i = Math.min(NS - 1, Math.floor(x)), u = x - i; return { p: [mix(S[i][0], S[i + 1][0], u), mix(S[i][1], S[i + 1][1], u), 0], t: mix(TH[i], TH[i + 1], u) }; };
  const parts = []; // {o,X,Y,Z,d:[dx,dy,dz], r: reach, name}
  const part = (name, o, X, Y, d, reach, data) => { const p = { name, o, X, Y, Z: cross(X, Y), d, reach, ...data }; parts.push(p); return p; };
  for (let k = 0; k <= 6; k++) { const s = k / 6, q = at(s); part('spine' + k, q.p, [Math.cos(q.t), -Math.sin(q.t), 0], [Math.sin(q.t), Math.cos(q.t), 0], [(ctl(P.tf, s) + ctl(P.tb, s)) / 2, 1 / 6, ctl(P.tw, s)], 0.14, { s }); }

  // trunk: an elliptic tube round the spine, rounded at both ends
  function trunk(x, y, z) {
    let best = 1e9, bi = 0, bu = 0, ba = 0;
    for (let i = 0; i < NS; i++) { const a = S[i], b = S[i + 1], ex = b[0] - a[0], ey = b[1] - a[1], qx = x - a[0], qy = y - a[1]; let u = (qx * ex + qy * ey) * NS * NS; const uu = u < 0 ? 0 : u > 1 ? 1 : u; const dx = qx - ex * uu, dy = qy - ey * uu, d = dx * dx + dy * dy; if (d < best) { best = d; bi = i; bu = uu; ba = u; } }
    // settle the foot of the perpendicular on the smooth curve, not on its chords
    let s = (bi + bu) / NS, t = 0, cx = 0, cy = 0, tx = 0, ty = 0;
    for (let q = 0; q < 3; q++) { const f = s * NS, i = f >= NS ? NS - 1 : f | 0, u = f - i, A = S[i], B = S[i + 1], u2 = u * u, u3 = u2 * u, h1 = (u3 - 2 * u2 + u) / NS, h2 = (u3 - u2) / NS, h3 = 3 * u2 - 2 * u3; cx = A[0] * (1 - h3) + B[0] * h3 + SX[i] * h1 + SX[i + 1] * h2; cy = A[1] * (1 - h3) + B[1] * h3 + SY[i] * h1 + SY[i + 1] * h2; t = TH[i] + (TH[i + 1] - TH[i]) * u; tx = Math.sin(t); ty = Math.cos(t); if (q === 2) break; const k = (TH[i + 1] - TH[i]) * NS, aa = (x - cx) * ty - (y - cy) * tx, den = Math.max(0.35, 1 - k * aa); s = clamp(s + ((x - cx) * tx + (y - cy) * ty) / den); }
    const c = [cx, cy], nx = ty, ny = -tx; let a = (x - cx) * nx + (y - cy) * ny, ax = 0;
    if (s <= 1e-6 || s >= 1 - 1e-6) ax = (x - cx) * tx + (y - cy) * ty;
    const rf = ctl(P.tf, s), rb = ctl(P.tb, s), w = ctl(P.tw, s), m = (rf - rb) / 2, r = (rf + rb) / 2; a -= m; const cap = s < 0.5 ? P.cap0 : P.cap1;
    let qa = a / r, qz = z / w, qc = ax / cap; const k0 = Math.sqrt(qa * qa + qz * qz + qc * qc), k1 = Math.sqrt((qa / r) ** 2 + (qz / w) ** 2 + (qc / cap) ** 2);
    return k1 < 1e-6 ? -Math.min(r, w) : k0 * (k0 - 1) / k1;
  }

  // ---------- head ----------
  const nk = at(1), ha = P.hp * rad, HX = [Math.cos(ha), -Math.sin(ha), 0], HY = [Math.sin(ha), Math.cos(ha), 0]; const H = P.H;
  const hw = (x, y, z) => [HX[0] * x * H + HY[0] * y * H, HX[1] * x * H + HY[1] * y * H, z * H];
  const HO = sub(nk.p, hw(P.nx, P.ny, 0)); const HP = (x, y, z) => add(HO, hw(x, y, z));
  const head = part('head', HO, HX, HY, [H, H, H], H * 1.1);
  part('face', HP(0.55, -0.45, 0), HX, HY, [H * P.face, H * P.face, H * P.face], H * 0.6);
  part('jaw', HP(0.55 * P.face, -0.42 - 0.40 * P.face, 0), HX, HY, [H * P.face, H * P.face, H * P.face], H * 0.3);
  const F = P.face, ey = P.eye, el = P.eyeAz * rad, eyeC = [Math.cos(el) * P.eyeR + 0.04, P.eyeY, Math.sin(el) * P.eyeR];
  const eyeF = (sg) => { const X = norm([Math.cos(el * 0.86), -0.06, sg * Math.sin(el * 0.86)]); const Zv = norm(cross(X, [0, 1, 0])), Yv = cross(Zv, X); return { X, Y: Yv, Z: Zv }; };
  const eyes = [1, -1].map((sg) => { const f = eyeF(sg), o = [eyeC[0], eyeC[1], eyeC[2] * sg]; const w = (v) => norm(hw(v[0], v[1], v[2])); part(sg > 0 ? 'eyeL' : 'eyeR', HP(...o), w(f.X), w(f.Y), [H * ey, H * ey, H * ey], H * ey * 1.0); return { o, f, sg }; });
  const earF = [1, -1].map((sg) => { const o = [P.earX, P.earY, sg * P.earZ]; const Y = norm([-0.22, 1, 0]), Z = norm([0.38, 0.05, sg]), X = norm(cross(Y, Z)); const Y2 = norm(cross(Z, X)); const X2 = X[0] < 0 ? mul(X, -1) : X; const w = (v) => norm(hw(v[0], v[1], v[2])); part(sg > 0 ? 'earL' : 'earR', HP(...o), w(X2), w(Y2), [H * P.ear, H * P.ear, H * P.ear], H * P.ear * 0.8); return { o, X: X2, Y: Y2, Z, sg }; });
  part('nose', HP(0.98, -0.34, 0), HX, HY, [H * Math.max(0.2, P.nose), H * F, H * Math.max(0.2, P.nose)], H * 0.13);

  const ell = (x, y, z, a, b, c) => { const k0 = Math.sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2), k1 = Math.sqrt((x / (a * a)) ** 2 + (y / (b * b)) ** 2 + (z / (c * c)) ** 2); return k1 < 1e-9 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; };
  const cap = (x, y, z, a, b, ra, rb) => { const ex = b[0] - a[0], ey2 = b[1] - a[1], ez = b[2] - a[2], qx = x - a[0], qy = y - a[1], qz = z - a[2]; const u = clamp((qx * ex + qy * ey2 + qz * ez) / (ex * ex + ey2 * ey2 + ez * ez + 1e-12)); const dx = qx - ex * u, dy = qy - ey2 * u, dz = qz - ez * u; return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * u); };
  // the head in its own units; tag says what is nearest: used for colour only
  let mouthD = 1, nostD = 1, lidD = 1;
  function headD(x, y, z) {
    const az = Math.abs(z);
    let d = ell(x + 0.10, y - 0.18, z, P.cx, P.cy, P.cz);
    d = smin(d, ell(x - 0.42, y - 0.20, z, 0.60, 0.62, 0.62 * P.cz / 0.84), 0.25);                  // forehead
    if (P.mid > 0.01) { d = smin(d, ell(x + 0.30, y - 0.78, z, 0.52 * P.mid, 0.50 * P.mid, 0.42 * P.mid), 0.28); d = smin(d, ell(x + 0.92, y - 0.10, z, 0.40 * P.mid, 0.62 * P.mid, 0.40 * P.mid), 0.3); } // midbrain and hindbrain show through
    d = smin(d, ell(x - 0.42 * F, y + 0.40 * F, z, 0.55 * F, 0.52 * F, 0.56 * F), 0.28);            // face
    d = smin(d, ell(x - 0.30 * F, y + 0.62 * F, z, 0.52 * F, 0.30 * F, 0.47 * F), 0.22);            // jaw
    d = smin(d, ell(x - 0.60 * F, y + 0.50 * F, az - 0.29 * F, 0.31 * F * P.fat, 0.29 * F * P.fat, 0.27 * F * P.fat), 0.13); // cheeks
    d = smin(d, ell(x - 0.80 * F, y + 0.83 * F, z, 0.145 * F, 0.12 * F, 0.17 * F), 0.13);           // chin
    if (P.arch > 0.01) for (let i = 0; i < 3; i++) d = smin(d, ell(x + 0.05 - 0.28 * (1 - i * 0.55), y + 0.60 + i * 0.13, az - 0.36 + 0.05 * i, 0.30 * P.arch, 0.115 * P.arch, 0.20 * P.arch), 0.05); // the arches that become the jaw and neck
    // eye sockets, lids
    const rx = x, ry = y; lidD = 1;
    { const e = eyes[z >= 0 ? 0 : 1], o = e.o, f = e.f; const px = rx - o[0], py = ry - o[1], pz = z - o[2]; const a = px * f.X[0] + py * f.X[1] + pz * f.X[2], b = py * f.Y[1] + px * f.Y[0] + pz * f.Y[2], c = px * f.Z[0] + py * f.Z[1] + pz * f.Z[2];
      const s = c * (z >= 0 ? 1 : -1); // towards the temple or the nose
      d = smax(d, -(ell(a - ey * (0.95 + 0.9 * (1 - P.pit)), b, c, ey * 0.75, ey * 0.98, ey * 1.45) ), ey * 0.75 * P.sock + 0.001) ;
      const ball = Math.sqrt(a * a + b * b + c * c); d = smin(d, ball - ey * 1.01, ey * 0.62);
      // the gap between the lids: a curved slit cut to behind the eyeball
      const cu = c / (ey * 1.02), low = -ey * 0.20 - ey * P.lidUp * (1 - cu * cu) * 0.0 + ey * 0.20 * cu * cu; const hh = ey * (0.016 + 0.62 * P.lid * Math.pow(Math.max(0, 1 - cu * cu), 0.8)); const gap = Math.max(Math.abs(b - low - hh * 0.55) - hh, Math.abs(c) - ey * 1.0, ey * (1.10 - 0.09 * P.crease - 0.40 * clamp(P.lid * 4)) - a); lidD = gap; if (P.slit > 0.5) d = smax(d, -gap, ey * 0.07);
    }
    if (P.nose > 0.02) { const n = P.nose; d = smin(d, cap(x, y, z, [0.93, -0.04, 0], [0.99 + 0.07 * n, -0.30, 0], 0.055 * n, 0.080 * n), 0.13); d = smin(d, Math.hypot(x - 0.985 - 0.09 * n, y + 0.345, z) - 0.092 * n, 0.07); d = smin(d, ell(x - 0.955 - 0.04 * n, y + 0.375, az - 0.092 * n, 0.072 * n, 0.056 * n, 0.052 * n), 0.035); nostD = Math.hypot((x - 1.005 - 0.05 * n) * 0.8, y + 0.425, (az - 0.046) * 1.15) - 0.026 * n; d = smax(d, -nostD, 0.022); }
    { // lips and the line between them
      const m = P.lips, w = 0.205 * F, xx = 0.93 * F + 0.045 * m, yy = -0.555 * F - 0.02; const u = clamp(az / w); const cx = xx - 0.13 * u * u, cy = yy + P.smile * 0.05 * u * u; const open = P.mouth;
      if (m > 0.02) { d = smin(d, Math.hypot((x - cx) * 0.9, (y - cy - 0.036 - open * 0.045 * (1 - u * u) + 0.012 * Math.exp(-((az / 0.022) ** 2))) * 1.05, Math.max(0, az - w)) - 0.046 * m * (1 - 0.72 * u * u), 0.045); d = smin(d, Math.hypot((x - cx + 0.018) * 0.9, (y - cy + 0.040 + open * 0.13 * (1 - u * u)) * 1.0, Math.max(0, az - w)) - 0.052 * m * (1 - 0.70 * u * u), 0.045); }
      mouthD = Math.max(Math.abs(y - cy + open * 0.045 * (1 - u * u)) - 0.006 - open * 0.085 * (1 - u * u), az - w * 0.96, xx - 0.13 * u * u - (0.075 + open * 0.24) * (1 - u * u) + 0.004 - x); d = smax(d, -mouthD, 0.018);
    }
    if (P.ear > 0.02) { const e = earF[z >= 0 ? 0 : 1], q = P.ear, px = x - e.o[0], py = y - e.o[1], pz = z - e.o[2]; const a = (px * e.X[0] + py * e.X[1] + pz * e.X[2]) / q, b = (px * e.Y[0] + py * e.Y[1] + pz * e.Y[2]) / q, c = (px * e.Z[0] + py * e.Z[1] + pz * e.Z[2]) / q;
      if (Math.abs(a) < 1.3 && Math.abs(b) < 1.4 && Math.abs(c) < 1.2) { const wide = 0.62 + 0.14 * b; const rr = Math.hypot(a / wide, b / 0.98); let g = Math.max(ell(a, b, c, wide, 0.98, 0.16), -9); const rim = Math.hypot((rr - 0.90) * 0.72, c - 0.10) - 0.095 * clamp(1.25 - 0.4 * clamp(-b)); const inner = Math.hypot((Math.hypot(a - 0.02, (b + 0.02) * 0.80) - 0.40) * 0.9, c - 0.10) - 0.07; g = smin(g, rim, 0.09); if (a > -0.5) g = smin(g, inner, 0.09); const dent = ell(a - 0.10, b + 0.14, c - 0.16, 0.26, 0.36, 0.20); g = smax(g, -dent, 0.08); d = smin(d, g * q * 0.8, 0.045); } else d = Math.min(d, (Math.hypot(a, b, c) - 1.15) * q * 0.8 + 0.1); }
    return d;
  }

  // ---------- limbs ----------
  const ik = (a, c, l1, l2, pole) => { const ac = sub(c, a), D = len(ac) || 1e-6, L = clamp(D, Math.abs(l1 - l2) * 1.02 + 1e-5, (l1 + l2) * 0.999), u = mul(ac, 1 / D); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); let n = sub(pole, a); n = norm(sub(n, mul(u, dot(n, u)))); return { m: add(add(a, u, x), n, h), e: add(a, u, L), n }; };
  const limbs = [];
  const bone = (name, a, b, side, r, reach) => { const Y = norm(sub(b, a)); let X = norm(sub(side, mul(Y, dot(side, Y)))); part(name, a, X, Y, [r, len(sub(b, a)), r], reach ?? r * 1.0); };
  // targets are given from the head (arms) or the pelvis (legs), so they follow the pose
  function limb(kind, sg) {
    const arm = kind === 'arm', K = P[kind][sg > 0 ? 0 : 1]; const base = at(arm ? P.sh : P.hipS), f = base.t; const X = [Math.cos(f), -Math.sin(f), 0], Y = [Math.sin(f), Math.cos(f), 0]; const loc = (v) => add(add(add(base.p, X, v[0]), Y, v[1]), [0, 0, 1], v[2] * sg);
    const root = loc(arm ? P.shO : P.hipO); const l1 = arm ? P.ua : P.th1, l2 = arm ? P.fa : P.sh1, r = arm ? P.ar : P.lr;
    const target = arm ? HP(K.t[0], K.t[1], K.t[2] * sg) : loc(K.t), pole = arm ? loc(K.p) : loc(K.p); const j = ik(root, target, l1, l2, pole); const n = norm(sub(j.m, mul(add(root, j.e), 0.5)));
    bone(kind + 'U' + sg, root, j.m, n, r * 1.1); bone(kind + 'F' + sg, j.m, j.e, n, r * 0.9);
    // hand or foot frame: D along it, N out of the palm or sole
    const q = P[arm ? 'hand' : 'foot'], D0 = K.d, N0 = K.n; const wv = (v) => (arm ? add(add(mul(HX, v[0]), HY, v[1]), [0, 0, 1], v[2] * sg) : add(add(mul(X, v[0]), Y, v[1]), [0, 0, 1], v[2] * sg)); const D = norm(wv(D0)); let N = wv(N0); N = norm(sub(N, mul(D, dot(N, D)))); const T = mul(cross(D, N), 1); // T points to the thumb or great toe on both sides once signed
    const TS = K.flip ? -1 : 1; const Tn = mul(T, TS * sg); const W = j.e, L = q.l; const HPt = (d, t, nn) => add(add(add(W, D, d * L), Tn, t * L), N, nn * L);
    part(kind + 'H' + sg, W, Tn, D, [L * q.w, L, L * q.w], L * 0.28, { palm: N });
    const digits = [], fl = q.fl, fr = q.fr * L;
    if (arm) {
      const fw = q.w * 0.92; for (let i = 0; i < 4; i++) { const tt = (1.5 - i) / 3 * fw * 0.80; const ln = fl * [0.92, 1.0, 0.94, 0.76][i] * L, c1 = (K.c + 0.10 * i) , c2 = K.c * 1.15 + 0.12 * i; const b0 = HPt(0.50 - 0.02 * Math.abs(i - 1), tt, 0); const sp = q.spread * (1.5 - i) * 0.12; const d1 = norm(add(add(mul(D, Math.cos(c1)), N, Math.sin(c1)), Tn, sp)), d2 = norm(add(add(mul(D, Math.cos(c1 + c2)), N, Math.sin(c1 + c2)), Tn, sp)); const m1 = add(b0, d1, ln * 0.52), e1 = add(m1, d2, ln * 0.48); digits.push([b0, m1, e1, fr, fr * 0.90, fr * 0.78]); bone(kind + 'd' + i + 'a' + sg, b0, m1, Tn, fr, fr); bone(kind + 'd' + i + 'b' + sg, m1, e1, Tn, fr, fr); }
      { const b0 = HPt(0.16, q.w * 0.36, 0.02), dt = norm(add(add(mul(D, 0.62), Tn, 0.74 - 0.35 * K.c), N, 0.10 + 0.55 * K.c)), dt2 = norm(add(add(mul(D, 0.85), Tn, 0.40 - 0.55 * K.c), N, 0.10 + 0.6 * K.c)); const m1 = add(b0, dt, L * 0.27 * Math.min(1, fl / 0.42 + 0.2)), e1 = add(m1, dt2, L * 0.23 * fl / 0.42); digits.push([b0, m1, e1, fr * 1.25, fr * 1.05, fr * 0.88]); bone(kind + 'd4a' + sg, b0, m1, N, fr, fr); bone(kind + 'd4b' + sg, m1, e1, N, fr, fr); }
    } else for (let i = 0; i < 5; i++) { const tt = (2 - i) / 4 * q.w * 0.84 + 0.02; const ln = fl * [1.15, 0.95, 0.85, 0.75, 0.62][i] * L, b0 = HPt(0.80 - 0.035 * i * i * 0.5, tt, -0.02); const c1 = K.c; const d1 = norm(add(mul(D, Math.cos(c1)), N, Math.sin(c1))); const e1 = add(b0, d1, ln); const rr = fr * [1.5, 1.05, 1, 0.95, 0.9][i]; digits.push([b0, add(b0, d1, ln * 0.5), e1, rr, rr * 0.98, rr * 0.95]); bone(kind + 'd' + i + 'a' + sg, b0, e1, Tn, rr, rr); }
    const c = mul(add(add(root, j.m), add(j.e, HPt(1, 0, 0))), 0.25); let R = 0; for (const p of [root, j.m, j.e, HPt(1.05 + fl * 0.3, 0, 0)]) R = Math.max(R, len(sub(p, c))); R += r * 1.6 + L * 0.3;
    // heel and sole for a foot, palm pads for a hand
    const pal = arm ? { o: HPt(0.27, 0, 0), a: 0.33 * L, b: q.w * 0.50 * L, c: q.t * L } : { o: HPt(0.42, 0, 0), a: 0.52 * L, b: q.w * 0.44 * L, c: q.t * L };
    const heel = arm ? null : { o: HPt(0.02, 0, 0.02), r: q.t * L * 1.05 }, ball = arm ? null : { o: HPt(0.70, 0.02, 0.01), a: 0.20 * L, b: q.w * 0.50 * L, c: q.t * 0.80 * L };
    const hc = HPt(0.5, 0, 0), hR = L * 0.95 + fr * 2; const fatU = P.fold;
    limbs.push({ joints: [root, j.m, j.e, HPt(0.5, 0, 0)], digits, arm, root, l1, c, R, d(x, y, z) {
      const fx = x - W[0], fy = y - W[1], fz = z - W[2]; let d = cap(x, y, z, root, j.m, r * (arm ? 1.18 : 1.45), r * 0.98);
      d = smin(d, cap(x, y, z, j.m, j.e, r * 0.98, r * 0.74), r * 0.35);
      if (fatU > 0.01) { const um = add(root, sub(j.m, root), 0.45), fm = add(j.m, sub(j.e, j.m), 0.35); d = smin(d, Math.hypot(x - um[0], y - um[1], z - um[2]) - r * (0.9 + 0.42 * fatU), r * 0.7); d = smin(d, Math.hypot(x - fm[0], y - fm[1], z - fm[2]) - r * (0.75 + 0.36 * fatU), r * 0.45); }
      if (Math.hypot(x - hc[0], y - hc[1], z - hc[2]) < hR + 0.05) {
        const a = fx * D[0] + fy * D[1] + fz * D[2], b = fx * Tn[0] + fy * Tn[1] + fz * Tn[2], c2 = fx * N[0] + fy * N[1] + fz * N[2]; const lo = (o, A, B, C) => { const u = sub(o, W); return ell(a - dot(u, D), b - dot(u, Tn), c2 - dot(u, N), A, B, C); };
        let h = lo(pal.o, pal.a, pal.b, pal.c); if (heel) { h = smin(h, Math.hypot(x - heel.o[0], y - heel.o[1], z - heel.o[2]) - heel.r, L * 0.16); h = smin(h, lo(ball.o, ball.a, ball.b, ball.c), L * 0.10); }
        let g = 1e9; for (const q2 of digits) { const e = smin(cap(x, y, z, q2[0], q2[1], q2[3], q2[4]), cap(x, y, z, q2[1], q2[2], q2[4], q2[5]), q2[3] * 0.25); g = smin(g, e, fr * (0.10 + 2.6 * q.web)); }
        h = smin(h, g, fr * (0.7 + 1.2 * q.web)); d = smin(d, h, r * 0.45 + L * 0.03);
      }
      return d; } });
  }
  limb('arm', 1); limb('arm', -1); limb('leg', 1); limb('leg', -1);

  // ---------- tail ----------
  const tb = at(0), tl = P.tail; const tn = 5, TT = []; { let p = add(tb.p, [Math.sin(tb.t), Math.cos(tb.t), 0], 0.02), t = tb.t + Math.PI; for (let i = 0; i < tn; i++) { TT.push(p); p = add(p, [Math.sin(t), Math.cos(t), 0], Math.max(0.012, tl / (tn - 1))); t -= P.tailCurl * rad; } }
  const tr = (i) => P.tailR * (1 - 0.72 * i / (tn - 1)); for (let i = 0; i < tn - 1; i++) bone('tail' + i, TT[i], TT[i + 1], [0, 0, 1], tr(i), tr(i) + 0.005);

  const heartQ = at(P.heartS), HB = add(heartQ.p, [Math.cos(heartQ.t), -Math.sin(heartQ.t), 0], P.heartX); const liverQ = at(0.52), LB = add(liverQ.p, [Math.cos(liverQ.t), -Math.sin(liverQ.t), 0], P.liverX);
  const nav = at(P.navS), NAV = add(nav.p, [Math.cos(nav.t), -Math.sin(nav.t), 0], ctl(P.tf, P.navS) * 0.98), NAVD = [Math.cos(nav.t), -Math.sin(nav.t), 0];
  part('navel', NAV, NAVD, [-NAVD[1], NAVD[0], 0], [P.navR, P.navR, P.navR], P.navR * 0.8);

  // g: -1 the whole body, 0 trunk and head, 1..4 one limb. Settling a point on
  // its own part keeps a hand resting on a cheek from tearing.
  function sdf(x, y, z, g = -1) {
    if (g > 0) { const l = limbs[g - 1], e = l.d(x, y, z); const f = clamp(1 - (Math.hypot(x - l.root[0], y - l.root[1], z - l.root[2]) / (l.l1 * 0.85 + 0.01))); if (f <= 0) return e; return smin(core(x, y, z), e, (l.arm ? P.kArm : P.kLeg) * f * (2 - f) + 1e-5); }
    let d = core(x, y, z);
    for (const l of limbs) { if (g === 0) { const f = clamp(1 - (Math.hypot(x - l.root[0], y - l.root[1], z - l.root[2]) / (l.l1 * 0.85 + 0.01))); if (f > 0) d = smin(d, l.d(x, y, z), (l.arm ? P.kArm : P.kLeg) * f * (2 - f) + 1e-5); continue; }
      const far = Math.hypot(x - l.c[0], y - l.c[1], z - l.c[2]) - l.R; if (far > 0.16) { d = Math.min(d, far); continue; } const e = l.d(x, y, z); const f = clamp(1 - (Math.hypot(x - l.root[0], y - l.root[1], z - l.root[2]) / (l.l1 * 0.85 + 0.01))); d = smin(d, e, (l.arm ? P.kArm : P.kLeg) * f * (2 - f) + P.kTouch); }
    return d;
  }
  function core(x, y, z) {
    let d = trunk(x, y, z); if (P.navR > 0) { const e = add(NAV, NAVD, P.navR * 0.9); d = smin(d, cap(x, y, z, add(NAV, NAVD, -P.navR), e, P.navR * 1.25, P.navR), P.navR * 1.1); }
    if (P.heartR > 0.001) d = smin(d, Math.hypot(x - HB[0], y - HB[1], z * 0.9) - P.heartR, 0.06); if (P.liverR > 0.001) d = smin(d, Math.hypot(x - LB[0], y - LB[1], z * 0.85) - P.liverR, 0.07);
    if (P.butt > 0.01) { const b = at(0.05), q = add(b.p, [Math.cos(b.t), -Math.sin(b.t), 0], -P.butt * 0.35), dd = Math.hypot(x - q[0], y - q[1], Math.abs(z) - P.butt * 0.62) - P.butt; d = smin(d, dd, 0.09); }
    const qx = x - HO[0], qy = y - HO[1]; const hd = Math.hypot(qx, qy, z); let hv = hd - H * 1.15; if (hv < 0.22) hv = headD((qx * HX[0] + qy * HX[1]) / H, (qx * HY[0] + qy * HY[1]) / H, z / H) * H; d = smin(d, hv, P.neckK);
    if (tl > 0.001) { let t = 1e9; for (let i = 0; i < tn - 1; i++) t = smin(t, cap(x, y, z, TT[i], TT[i + 1], tr(i), tr(i + 1)), 0.02); d = smin(d, t, 0.05); }
    return d;
  }
  // rows of somites: a ripple along the back of the young embryo
  return { P, sdf, parts, S, TH, at, HP, H, HX, HY, HO, eyes: eyes.map((e) => ({ p: HP(...e.o), r: H * ey, X: norm(hw(...e.f.X)), Y: norm(hw(...e.f.Y)), sg: e.sg })), nav: NAV, navD: NAVD, heart: HB, liver: LB, tail: TT, tr, limbs,
    trunkR: (s) => ({ f: ctl(P.tf, s), b: ctl(P.tb, s), w: ctl(P.tw, s) }), mouthAt: () => HP(0.95 * F, -0.57 * F, 0), headD };
}
