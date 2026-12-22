// Shapes some of the sixteen ages away from the page's main thread.
import { rest, stage } from './bake.js';
onmessage = ({ data }) => { const { R, m } = rest(data.h); if (data.first) postMessage({ rest: { n: R.n, P: R.P, I: R.I, grp: R.grp }, m }); for (const name of data.names) { const s = stage(R, name); postMessage({ name, stage: s }, [s.pos.buffer, s.nor.buffer]); } };
