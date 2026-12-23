#!/usr/bin/env node
const { args, open, fail, fs } = require('./common.cjs');
const o = args(`node speed.cjs <page> <gl|gpu> --variants <file.json | 'name=js;;name=js'> [--rounds 3] [--frames 3] [--w 450 --h 350] [--time 110]
How long a picture takes, and what each part adds. Every variant is a line of js (x = window.__x). The variants take turns, so that a busy machine disturbs all alike; the best round counts.
Needs window.__x.step(n): draws n pictures and waits until the graphics card has finished (see references/testing.md). Run it alone: anything else that runs at the same time spoils it.`);
(async () => {
  const mode = o._[1], raw = String(o.variants || 'as it is='), V = fs.existsSync(raw) ? Object.entries(JSON.parse(fs.readFileSync(raw))) : raw.split(';;').map(s => [s.slice(0, s.indexOf('=')), s.slice(s.indexOf('=') + 1)]);
  const { b, p } = await open({ w: 450, h: 350, ...o }, mode);
  const r = await p.evaluate(async ([V, R, F]) => { const x = window.__x; if (!x || !x.step) throw new Error('window.__x.step(n) is missing'); if (x.stop) x.stop(); const out = {}; for (let k = 0; k < R; k++) for (const [n, js] of V) { await (0, eval)('async x=>{' + js + '}')(x); await x.step(1); const t = performance.now(); await x.step(F); (out[n] = out[n] || []).push((performance.now() - t) / F); } return out; }, [V, +(o.rounds || 3), +(o.frames || 3)]);
  const first = Math.min(...Object.values(r)[0]); for (const [n, a] of Object.entries(r)) { const m = Math.min(...a); console.log(n.padEnd(22), m.toFixed(1).padStart(8), 'ms', (m / first).toFixed(2).padStart(6) + 'x', '  rounds', a.map(q => q.toFixed(0)).join(' ')); }
  await b.close(); process.exit(0);
})().catch(fail);
