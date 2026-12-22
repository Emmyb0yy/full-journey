// Checks the numbers the film rests on: node test/story-check.mjs
import assert from 'node:assert/strict';
import * as S from '../js/story.js';
import { ORDER } from '../js/stages.js';
const { FACTS, E } = S; let n = 0; const ok = (name, c) => { assert.ok(c, name); n++; console.log('ok  ' + name); }; const near = (a, b, e) => Math.abs(a - b) <= e;
ok('the film ends 268 days after fertilization', near(S.days(E.end), FACTS.birthDays, 1e-6)); ok('and the baby is out on that day', near(S.days(E.out), 268, 1e-6));
ok('clock: two cells at 25.8 h', near(S.days(0) * 24, 25.79, 1e-6)); ok('clock: four cells by 38.3 h', near(S.days(E.c4b) * 24, 38.33, 1e-6)); ok('clock: eight by 58.7 h', near(S.days(E.c8b) * 24, 58.74, 1e-6)); ok('clock: morula at 88.9 h', near(S.days(E.comp1) * 24, 88.92, 1e-6)); ok('clock: blastocyst at 109.9 h', near(S.days(E.cav1) * 24, 109.92, 1e-6));
ok('clock: the heart starts on day 22', near(S.days(E.beat), 22, 1e-6)); ok('no pulse before that', S.pulse(E.beat - 0.05) === 0);
{ let last = -1, up = true; for (let t = 0; t <= E.end; t += 0.05) { const d = S.days(t); if (d < last - 1e-9) up = false; last = d; } ok('the calendar never runs backwards', up); }
{ let last = 0, up = true; for (let d = 1; d <= 268; d += 0.5) { const l = S.lengthAt(d); if (l < last) up = false; last = l; } ok('it never shrinks', up); }
ok('about 3 mm on day 22 to 23', near(S.lengthAt(22.5), 3, 0.4)); ok('about 3 cm at eight weeks', near(S.lengthAt(56), 30, 1)); ok('term baby is 34 cm crown to rump', near(S.lengthAt(268), 340, 1));
{ let good = true; for (let t = 0; t <= E.end; t += 0.1) { const c = S.counter(t); if (c.doctor - c.w !== 2) good = false; } ok('the doctor’s count is always two weeks ahead', good); }
ok('the counter ends on 38 weeks, 40 by the doctor’s count', S.counter(E.end).big === '38 weeks' && S.counter(E.end).doctor === 40);
{ const wk = (T) => S.days(T) / 7; const mid = (id) => { const i = S.CHAPTERS.findIndex((c) => c.id === id); return [S.CHAPTERS[i].at, S.CHAPTERS[i + 1] ? S.CHAPTERS[i + 1].at : E.end]; };
  for (const [id, a, b] of [['tube', 17, 24.5], ['beat', 21.5, 30], ['buds', 28, 40], ['hands', 37, 52], ['cord', 60, 98], ['bones', 90, 150], ['eyes', 145, 200], ['turn', 185, 268], ['labour', 262, 268]]) { const [p, q] = mid(id); ok(`${id}: weeks ${wk(p).toFixed(1)} to ${wk(q).toFixed(1)}`, S.days(p) >= a && S.days(q) <= b); } }
ok('the cervix is closed before labor and 10 cm at the end of it', S.cervix(E.lab0) === 0 && near(S.cervix(E.lab1), 10, 1e-6)); ok('the head is wide enough to need all of it', FACTS.bpd <= FACTS.cervix && FACTS.bpd < FACTS.inlet[0]);
ok('sixteen body stages, used in order', ORDER.length === 16 && S.KEYT.every((k, i) => !i || k[1] >= S.KEYT[i - 1][1]));
{ let worst = 0, at = 0, p = null; for (let t = 0; t <= E.end; t += 1 / 30) { const c = S.camera(t), f = S.frame(c); if (p) { const d = S.len(S.sub(f.pos, p.f.pos)) / Math.min(c.dist, p.c.dist); if (d > worst) { worst = d; at = t; } } p = { c, f }; } ok(`one unbroken camera move (largest step ${worst.toFixed(3)} of the view, at ${at.toFixed(1)} s)`, worst < 0.1); }
{ let good = true; for (let k = -5; k < 1; k += 0.01) { const mm = Math.pow(10, k), b = S.scaleBar(mm, 92); if (!(b.px > 20 && b.px < 92 * 1.36)) good = false; } ok('the scale bar fits at every zoom', good); }
ok('all 22 scenes in order', S.CHAPTERS.length === 22 && S.CHAPTERS.every((c, i) => !i || c.at > S.CHAPTERS[i - 1].at + 3)); ok('no em dashes in the captions', !S.CHAPTERS.some((c) => /\u2014/.test(c.line + c.name)));
console.log(`${n} checks passed`);
