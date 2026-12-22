// Works out the body at every age and packs it for the graphics card.
// Runs in a worker on the page, and directly when the film is rendered.
import { body } from './body.js';
import { STAGES, ORDER, REST } from './stages.js';
import { restMesh, carry, gradient } from './mesher.js';
import { clamp, add, sub, mul, dot, len, norm, cross, mix } from './maths.js';

/** Fixed facts about each point of the shared mesh, read once from the sampling pose. */
export function marks(R) {
  const n = R.n, B = R.B, a = new Float32Array(n * 4).fill(9), b = new Float32Array(n * 4), P = B.parts, H = B.H; const by = {}; P.forEach((p, i) => { by[p.name] = i; }); const F = B.P.face, w = 0.205 * F, yy = -0.555 * F - 0.02;
  for (let i = 0; i < n; i++) { const p = [R.P[i * 3], R.P[i * 3 + 1], R.P[i * 3 + 2]], q = sub(p, B.HO), hx = dot(q, B.HX) / H, hy = dot(q, B.HY) / H, hz = p[2] / H; const top = P[R.wi[i * R.K]], g = R.grp[i];
    if (g === 0 && len(q) < H * 1.5) { const e = B.eyes[hz >= 0 ? 0 : 1], d = sub(p, e.p), Z = cross(e.X, e.Y); if (dot(d, e.X) > 0) { a[i * 4] = dot(d, e.Y) / e.r; a[i * 4 + 1] = dot(d, Z) / e.r * (hz >= 0 ? 1 : -1); } if (hx > 0.5) { a[i * 4 + 2] = Math.abs(hz) / w; a[i * 4 + 3] = (hy - yy) / 0.1; } b[i * 4 + 3] = /^ear/.test(top.name) ? 1 : 0; const hu = clamp((hx + 0.35) / 1.10), hl = hy + 0.35 - 0.90 * hu * hu * (3 - 2 * hu) + 0.05 * Math.cos(hz * 6); if (!b[i * 4 + 3] && hy > -0.42) b[i * 4 + 2] = -clamp(hl * 2.6); }
    if (g > 0) { const l = B.limbs[g - 1], [s, m, e, h] = l.joints; const L1 = len(sub(m, s)), L2 = len(sub(e, m)); const t1 = dot(sub(p, s), norm(sub(m, s))) / L1, t2 = dot(sub(p, m), norm(sub(e, m))) / L2; const far = len(sub(p, e)) / (L1 + L2); b[i * 4] = clamp(t2 > 0 ? 0.5 + 0.35 * clamp(t2) + (t2 > 1 ? far * 0.6 : 0) : 0.5 * clamp(t1), 0, 1.3);
      if (/d\d/.test(top.name) && !/a-?1$/.test(top.name.replace(/^leg/, 'leg_')) || /^legd/.test(top.name)) { const hp = P[by[top.name.slice(0, 3) + 'H' + (g % 2 ? '1' : '-1')]], q2 = sub(p, top.o), y = dot(q2, top.Y) / top.d[1], ax = add(top.o, top.Y, y * top.d[1]), rad = sub(p, ax), up = -dot(rad, hp.palm) / top.reach; b[i * 4 + 1] = clamp((y - 0.42) * 6) * clamp((up - 0.35) * 3) * clamp((1.45 - y) * 5); } }
    else if (/^spine\d/.test(top.name)) b[i * 4 + 2] = 1; }
  return { a, b, crown: B.HP(-0.42, 1.02, 0) };
}
/** One stage, scaled so the baby is one unit from crown to rump and centred. */
export function stage(R, name) {
  const Q = STAGES[name], m = carry(R, Q), B = m.B, n = R.n; const lo = B.at(0).p, ax = norm(sub(B.HO, add(lo, sub(B.at(0.12).p, lo), 0.5))); let a = 9, b = -9; const mn = [9, 9, 9], mx = [-9, -9, -9]; for (let i = 0; i < n; i++) if (R.grp[i] === 0) { const x = m.P[i * 3], y = m.P[i * 3 + 1], z = m.P[i * 3 + 2], t = x * ax[0] + y * ax[1]; a = Math.min(a, t); b = Math.max(b, t); mn[0] = Math.min(mn[0], x); mx[0] = Math.max(mx[0], x); mn[1] = Math.min(mn[1], y); mx[1] = Math.max(mx[1], y); }
  const ext = Math.max(b - a, /^d3/.test(name) ? Math.max(mx[0] - mn[0], mx[1] - mn[1]) : 0), s = 1 / ext, c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, 0]; const f = (p) => mul(sub(p, c), s);
  const pos = new Float32Array(n * 4), nor = new Int8Array(n * 4); for (let i = 0; i < n; i++) { pos[i * 4] = (m.P[i * 3] - c[0]) * s; pos[i * 4 + 1] = (m.P[i * 3 + 1] - c[1]) * s; pos[i * 4 + 2] = m.P[i * 3 + 2] * s; pos[i * 4 + 3] = m.X[i * 2]; nor[i * 4] = m.N[i * 3] * 127; nor[i * 4 + 1] = m.N[i * 3 + 1] * 127; nor[i * 4 + 2] = m.N[i * 3 + 2] * 127; nor[i * 4 + 3] = m.X[i * 2 + 1] * 127; }
  const spine = []; for (let i = 0; i <= 24; i++) { const q = B.at(i / 24), r = B.trunkR(i / 24); spine.push([...f(add(q.p, [-Math.cos(q.t), Math.sin(q.t), 0], r.b * 0.55)), q.t, r.f * s, r.b * s, r.w * s]); }
  const aux = { tail: f(B.tail[3]), s, eyes: B.eyes.map((e) => ({ p: f(e.p), r: e.r * s, X: e.X, Y: e.Y })), nav: f(add(B.nav, B.navD, Q.navR * 0.75)), navD: B.navD, navR: Q.navR * s, heart: f(B.heart), hr: Math.max(0.045, Q.heartR * 0.62) * s, liver: f(B.liver), spine, limbs: B.limbs.map((l) => ({ j: l.joints.map(f), r: l.arm ? Q.ar * s : Q.lr * s, d: l.digits.map((d) => [f(d[0]), f(d[1]), f(d[2]), d[3] * s]) })), head: { o: f(B.HO), X: B.HX, Y: B.HY, H: B.H * s }, mouth: f(B.mouthAt()), chest: f(add(B.at(0.72).p, [Math.cos(B.at(0.72).t), -Math.sin(B.at(0.72).t), 0], 0.06)) };
  return { pos, nor, aux };
}
/** What the early sheet needs to land on the first stage: its surface, in sheet axes, normalised. */
export function landing(aux0) {
  const B = body(STAGES.d30); const s = aux0.s; const o = aux0.head.o, HO = B.HO, c = [HO[0] - o[0] / s, HO[1] - o[1] / s, 0]; // recover the centre
  const inv = (x, y, z) => [-y / s + c[0], x / s + c[1], z / s]; const fw = (p) => { const q = mul(sub(p, c), s); return [q[1], -q[0], q[2]]; };
  const sdf = (x, y, z) => { const q = inv(x, y, z); return B.sdf(q[0], q[1], q[2]) * s; }; const g4 = [0, 0, 0, 0]; const grad = (p, g) => { const q = inv(...p); gradient(B.sdf, q[0], q[1], q[2], 0.0022, g4); g[0] = g4[1]; g[1] = -g4[0]; g[2] = g4[2]; };
  const path = [...B.tail].reverse().slice(0, 4).map(fw); for (let i = 1; i <= 12; i++) path.push(fw(B.at(i / 12 * 0.96).p)); path.push(fw(B.HP(-0.42, -0.10, 0)), fw(B.HP(-0.15, 0.32, 0)), fw(B.HP(0.35, 0.15, 0)), fw(B.HP(0.62, -0.05, 0))); return { sdf, grad, path };
}
export function rest(h) { const R = restMesh(REST, h); return { R, m: marks(R) }; }
export { ORDER };
