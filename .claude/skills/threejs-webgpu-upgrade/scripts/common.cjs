// Shared by the scripts: how to open a page with real WebGPU or with WebGL2 on a machine without a graphics card, and how to read the arguments.
const path = require('path'), fs = require('fs');
const playwright = (() => { for (const d of [process.cwd(), __dirname]) { try { return require(require.resolve('playwright', { paths: [d] })); } catch (_) {} } try { return require('playwright'); } catch (_) { console.error('playwright is missing: npm i playwright (or run on a machine that has it)'); process.exit(3); } })();
const FLAGS = {
  gpu: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'],
  gl: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
};
// --key value, --flag, and the rest in _
function args(help) {
  const o = { _: [] }, a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) { if (a[i].startsWith('--')) { const k = a[i].slice(2); o[k] = a[i + 1] !== undefined && !a[i + 1].startsWith('--') ? a[++i] : true; } else o._.push(a[i]); }
  if (o.help || (!o._.length && help)) { console.log(help); process.exit(o.help ? 0 : 3); }
  if (o.time) setTimeout(() => { console.log('TIMEOUT after ' + o.time + ' s'); process.exit(2); }, +o.time * 1000);
  return o;
}
const url = (p, hash = '') => (/^(https?|file|data):/.test(p) ? p : 'file://' + path.resolve(p)) + (hash ? '#' + hash : '');
// --freeze: the page gets a clock that stands still until __tick moves it, and the same random numbers every time. So a page without any handles can be photographed at a known moment.
// The random series starts again with every large array of numbers: another version of three.js takes another count of random numbers for its own ids, and without this every cloud of points made after them would differ.
const FREEZE = `(() => { let now = 1000, q = [], id = 0, a = 12345; const d0 = 1.7e12, raf = window.requestAnimationFrame.bind(window), D = Date;
  Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const F = Float32Array; window.Float32Array = new Proxy(F, { construct(t, v, n) { if (typeof v[0] === 'number' && v[0] >= 300) a = 12345; return Reflect.construct(t, v, n); } }); F.prototype.constructor = window.Float32Array;
  window.requestAnimationFrame = f => { q.push([++id, f]); return id; }; window.cancelAnimationFrame = i => { q = q.filter(x => x[0] !== i); }; performance.now = () => now; D.now = () => d0 + now;
  window.__tick = async (n, ms) => { for (let i = 0; i < n; i++) { now += ms; const l = q; q = []; for (const [, f] of l) { try { f(now); } catch (e) { console.error(String(e && e.stack || e)); } } await new Promise(r => raf(r)); } return now; };
  const pump = () => { if (window.__started) return; const l = q; q = []; if (l.length) window.__live = (window.__live || 0) + 1; for (const [, f] of l) { try { f(now); } catch (e) { console.error(String(e && e.stack || e)); } } raf(pump); }; raf(pump); })()`;
// when is a page ready? If __ready stands anywhere in its code (assets/starter), when it says so: WebGPU starts late, and a canvas is there long before. Otherwise when it is loaded and shows a canvas
const SHOWS = "document.readyState === 'complete' && [...document.querySelectorAll('canvas')].some(c => c.clientWidth)";
// one page on one path. The page forces WebGL2 by itself when its hash holds "webgl" (assets/starter does)
async function open(o, mode, view = {}) {
  const b = await playwright.chromium.launch({ args: FLAGS[mode] }), p = await b.newPage({ viewport: { width: +(view.w || o.w || 720), height: +(view.h || o.h || 720) }, deviceScaleFactor: +(view.dpr || o.dpr || 1) });
  const errors = []; p.on('pageerror', e => { errors.push(e.message); if (o.log) console.log('  page error:', e.message.slice(0, 600)); }); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); if (o.log && !/GPU stall/.test(m.text())) console.log('  page:', m.type(), m.text().slice(0, 1500)); });
  if (o.freeze) await p.addInitScript(FREEZE);
  let says = false; const reads = []; p.on('response', r => { if (/document|script/.test(r.request().resourceType())) reads.push(r.text().then(x => { if (x.includes('__ready')) says = true; }, () => {})); });
  const t = Date.now(); await p.goto(url(o._[0], o.hash === undefined ? (o.freeze ? (mode === 'gl' ? 'webgl' : '') : mode === 'gl' ? 'dbg-webgl' : 'dbg') : o.hash === true ? '' : o.hash));
  await Promise.all(reads); const ready = o.ready || (says ? 'window.__ready' : SHOWS) + (o.and ? ` && (() => { try { return !!(${o.and}); } catch (_) { return false; } })()` : '');
  await p.waitForFunction(ready, null, { timeout: (+o.start || 180) * 1000, polling: 50 }).catch(() => { throw new Error(`the page was not ready after ${+o.start || 180} s (waited for: ${ready}). Its errors: ${[...new Set(errors)].join(' | ') || 'none'}`); });
  return { b, p, errors, ms: Date.now() - t };
}
const fail = e => { console.log('FAIL', String(e.message || e).slice(0, 1500)); process.exit(1); };
// photographs of a canvas alone: a turning wheel or a message in front of it would look like a moving model
const ONLY = '*:not(canvas){visibility:hidden!important}canvas{visibility:visible!important}';
module.exports = { ONLY, playwright, FLAGS, args, url, open, fail, fs, path };
