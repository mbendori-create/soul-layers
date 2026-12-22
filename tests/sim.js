// Shared by tests/ui/damages.js and tests/ui/elements.js: opens the model with a clock that the test moves by itself, so that nothing waits for the slow drawing and two pictures can be compared.
const { chromium } = require('playwright');
const path = require('path');
const FILE = process.argv[2] || path.resolve(__dirname, '../soul_architecture_360_pro.html');
let failed = 0;
const errs = [];
const check = (ok, what, extra='') => { if(!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + what + (extra ? '  ' + extra : '')); };
const launch = () => chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});

// opens the model with a simulated clock. o.draw: really draw it; o.touch: a phone; o.data: a saved state; o.reduce: reduced motion; o.old: a browser without WebGL2; o.adapt: the picture quality follows the speed, as for a visitor
async function open(b, w, h, o = {}){
  const ctx = await b.newContext({viewport:{width:w, height:h}, isMobile:!!o.touch, hasTouch:!!o.touch, deviceScaleFactor:1, reducedMotion:o.reduce ? 'reduce' : 'no-preference'});
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if(m.type()==='error' || /THREE|INVALID_/.test(m.text())) errs.push(m.text().slice(0, 300)); });
  await p.addInitScript(d => { window.claude = {hot:{data:d, snapshot:f => { window.__saved = f(); }}}; }, o.data || {});
  if(o.old) await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(t, ...a){ return t==='webgl2' ? null : g.call(this, t, ...a); }; });
  if(!o.draw) await p.addInitScript(() => { let v; Object.defineProperty(window, '__soul', {configurable:true, get:() => v, set:x => { v = x; x.R.render = () => {}; }}); });
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window), pn = performance.now.bind(performance); let fake = false, now = 0, q = [];
    window.requestAnimationFrame = cb => { if(!fake) return raf(cb); q.push(cb); return q.length; }; performance.now = () => fake ? now : pn();
    window.__sim = {on(){ now = pn(); fake = true; }, ready:() => q.length > 0, step(ms = 1000/60){ now += ms; const l = q; q = []; for(const f of l) f(now); },
      jump(){ const s = window.__soul, O = s.O; Object.assign(O, {d:O.td, th:O.tth, ph:O.tph, ty:O.tty}); s.EX.f = s.S.explode ? 1 : 0; s.CRE.on = s.S.creator && !s.S.explode ? 1 : 0; },
      run(n, ms){ for(let k = 0; k < n; k++){ this.jump(); this.step(ms); } },
      // the picture as it is now, with every glide at its end and no time passing
      shot(){ const s = window.__soul, draw = s.R.render; s.R.render = () => {}; for(let k = 0; k < 2; k++){ this.jump(); s.settle(); this.step(0); } s.R.render = draw; s.R.render(s.scene, s.cam);
        const v = s.R.domElement, c = document.createElement('canvas'), w = c.width = v.width, h = c.height = v.height, g = c.getContext('2d', {willReadFrequently:true}); g.drawImage(v, 0, 0); return g.getImageData(0, 0, w, h).data; },
      // how many pixels of two pictures differ clearly
      diff(a, b, t = 12){ let n = 0; for(let i = 0; i < a.length; i += 4) if(Math.abs(a[i]-b[i]) + Math.abs(a[i+1]-b[i+1]) + Math.abs(a[i+2]-b[i+2]) + Math.abs(a[i+3]-b[i+3]) > t) n++; return n; },
      // the names of the parts that show now: how many, and what is wrong with them (not one of `want`, cut, under a button or the card, over another name)
      names(want){ const s = window.__soul, out = [], box = e => { const r = e.getBoundingClientRect(); return {t:e.textContent.trim(), l:r.left, r:r.right, u:r.top, d:r.bottom}; }, hit = (a, c) => a.l < c.r - 1 && a.r > c.l + 1 && a.u < c.d - 1 && a.d > c.u + 1;
        const on = s.dLabs.filter(L => L.on).map(L => box(L.el)), others = [...document.querySelectorAll('.lab')].filter(e => !e.hidden && +getComputedStyle(e).opacity > .5 && !e.classList.contains('dg')).map(box), cv = document.getElementById('cv').getBoundingClientRect(), H = cv.bottom - (s.VV ? s.VV.b : 0);
        const btn = [...document.querySelectorAll('.zoom button,#ovTop button,#info')].filter(e => !e.hidden).map(box).filter(r => r.r > r.l);
        on.forEach((a, i) => { if(!want.includes(a.t)) out.push('not a part: ' + a.t); if(a.l < cv.left - .5 || a.r > cv.right + .5 || a.u < cv.top - .5 || a.d > H + .5) out.push('cut: ' + a.t); if(btn.some(x => hit(a, x))) out.push('under a button or the card: ' + a.t);
          on.slice(i + 1).concat(others).forEach(c => { if(hit(a, c)) out.push(a.t + ' over ' + c.t); }); });
        return {n:on.length, of:want.length, out}; }}; });
  await p.goto('file://' + path.resolve(FILE) + (o.adapt ? '#dbg' : '#dbg&hq'), {timeout:180000});
  await p.waitForFunction(() => !document.getElementById('load') && window.__soul, null, {timeout:180000});
  await p.evaluate(() => window.__sim.on()); await p.waitForFunction(() => window.__sim.ready(), null, {polling:20, timeout:60000});      // the last real frame hands the model over to the simulated clock; on a busy computer it can come late
  if(o.touch && h > w) await p.evaluate(() => { window.__soul.ctlSheet.set('peek', false); window.__sim.run(4, 50); });
  return p;
}

// runs the parts one after the other (ONLY=a,b runs only these), and ends the test
async function run(parts){
  const b = await launch(), only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  for(const k in parts) if(!only || only.includes(k)) await parts[k](b);
  check(!errs.length, 'no errors on the page or in the shaders', [...new Set(errs)].slice(0, 3).join(' | '));
  await b.close();
  console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
  process.exit(failed ? 1 : 0);
}
module.exports = {check, errs, launch, open, run:parts => run(parts).catch(e => { console.log('FAIL', e.message); process.exit(1); })};
