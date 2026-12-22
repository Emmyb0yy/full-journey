// The body at every age, for the film renderer. Kept in /tmp between runs.
import fs from 'fs'; import crypto from 'crypto'; import { Worker, isMainThread, parentPort, workerData } from 'worker_threads'; import { fileURLToPath } from 'url'; import path from 'path';
import { rest, stage, landing, ORDER } from '../js/bake.js';
const h = +(process.env.MESH || 0.0085), dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'js');
if (!isMainThread) { const { R } = rest(h); for (const n of workerData) parentPort.postMessage([n, stage(R, n)]); }
export async function baked() {
  const key = crypto.createHash('md5').update(['body.js', 'stages.js', 'mesher.js', 'bake.js', 'maths.js'].map((f) => fs.readFileSync(path.join(dir, f))).join() + h).digest('hex').slice(0, 10), file = `/tmp/baked-${key}.bin`; const { R, m } = rest(h);
  let st = {}; if (fs.existsSync(file)) { const v8 = await import('v8'); st = v8.deserialize(fs.readFileSync(file)); } else { const W = 4; await Promise.all([...Array(W)].map((_, i) => new Promise((res, rej) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: ORDER.filter((_, k) => k % W === i) }); w.on('message', ([n, s]) => { st[n] = s; }); w.on('exit', res); w.on('error', rej); }))); const v8 = await import('v8'); fs.writeFileSync(file, v8.serialize(st)); }
  const stages = ORDER.map((n) => st[n]); return { R, m, stages, land: landing(stages[0].aux) };
}
