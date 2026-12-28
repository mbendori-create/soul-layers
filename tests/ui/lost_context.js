// The browser can take the drawing away from the page when the graphics card gives up ("webglcontextlost"). The shader of the figure has to stay short, so that this does not happen,
// and when the browser gives the drawing back the same page has to go on. MOBILE=1 for a phone. BACK=1 for a browser that prepares the shaders in the background, as Chrome does with a graphics card.
const { chromium } = require('playwright');
const path = require('path');
const FILE = process.argv[2] || path.resolve(__dirname, '../../soul_architecture_360_pro.html'), M = !!process.env.MOBILE, BACK = !!process.env.BACK;
let failed = 0;
const check = (ok, what, extra='') => { if(!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + what + (extra ? '  ' + extra : '')); };

(async () => {
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p = await b.newPage({viewport:M ? {width:360, height:640} : {width:560, height:420}, isMobile:M, hasTouch:M}), errs = []; p.on('pageerror', e => errs.push(e.message));
  if(BACK) await p.addInitScript(() => { const G = WebGL2RenderingContext.prototype, ext = G.getExtension, ask = G.getProgramParameter, link = G.linkProgram, at = new Map(); window.__early = 0;
    G.linkProgram = function(x){ at.set(x, performance.now() + 100 + Math.random()*900); return link.call(this, x); }; G.getExtension = function(n){ return n==='KHR_parallel_shader_compile' ? {COMPLETION_STATUS_KHR:0x91B1} : ext.call(this, n); };
    G.getProgramParameter = function(x, k){ if(k===0x91B1) return performance.now() > at.get(x); if(performance.now() < at.get(x)) window.__early++; return ask.call(this, x, k); }; });
  await p.addInitScript(() => { const G = WebGL2RenderingContext.prototype, l = G.linkProgram, r = window.requestAnimationFrame; let f = 0; window.__links = {};
    G.linkProgram = function(x){ window.__links[f] = (window.__links[f] || 0) + 1; return l.call(this, x); }; window.requestAnimationFrame = c => r(t => { f++; c(t); }); });
  await p.goto('file://' + path.resolve(FILE) + '#dbg', {timeout:60000}); await p.waitForFunction(() => !document.getElementById('load') && window.__soul, null, {timeout:60000});
  const code = await p.evaluate(() => { const t = window.__soul.vm.fragmentShader.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ''), n = f => (t.match(new RegExp('\\b' + f + '\\(', 'g')) || []).length - 1; return {body:n('bodyD'), sdf:n('sdfW')}; });
  check(code.body===1 && code.sdf===1, 'the long function of the body is called from one place only', JSON.stringify(code));      // a graphics card writes out every call anew: with 14 calls the shader was four times as long
  // how many different colours the picture has, always from the same place: an empty one has one
  const drawn = () => p.evaluate(async () => { const s = window.__soul, O = s.O; for(let k = 0; k < 4; k++){ s.S.auto = s.S.breath = false; O.th = O.tth = .4; O.ph = O.tph = 1.5; O.d = O.td = 6; O.ty = O.tty = 0; s.settle(); s.setT(3); await new Promise(requestAnimationFrame); } s.R.render(s.scene, s.cam); const v = s.R.domElement, c = document.createElement('canvas'); c.width = 60; c.height = 100; const x = c.getContext('2d', {willReadFrequently:true}); x.drawImage(v, 0, 0, 60, 100);
    const d = x.getImageData(0, 0, 60, 100).data, C = new Set(); for(let i = 0; i < d.length; i += 4) C.add((d[i] >> 3) + ',' + (d[i+1] >> 3) + ',' + (d[i+2] >> 3)); return C.size; });
  const links = await p.evaluate(() => Object.values(window.__links)); if(BACK) check(links.length===1 && links[0] > 9 && await p.evaluate(() => window.__early)===0, 'the shaders are ordered together, and the page never asks for one that is not ready', links.join(' ')); else check(links.length > 9 && Math.max(...links)===1, 'the shaders are prepared one in each frame, before the first picture', links.length + ' frames');
  await p.evaluate(() => { window.__mark = 1; window.__soul.S.auto = false; document.querySelector('[data-tg="crowns"]').click(); });
  const n0 = await drawn(), size = () => p.evaluate(() => [document.getElementById('cv').width, document.getElementById('cv').height, window.__soul.S.q].join(' ')), s0 = await size();
  for(const k of ['first', 'second']){
    await p.evaluate(() => { const x = window.__soul.R.getContext().getExtension('WEBGL_lose_context'); x.loseContext(); setTimeout(() => x.restoreContext(), 700); });
    await p.waitForFunction(() => document.getElementById('load'), null, {timeout:8000}); check(/הקשר הגרפי אבד/.test(await p.textContent('#load')), `the ${k} loss: a message while there is no drawing`);
    const back = await p.waitForFunction(() => !document.getElementById('load'), null, {timeout:15000}).then(() => true, () => false); check(back, `the ${k} loss: the message goes away when the drawing is back`);
    const n = await drawn(), r = await p.evaluate(() => ({same:!!window.__mark, crowns:window.__soul.S.crowns, lost:window.__soul.R.getContext().isContextLost()}));
    check(n0 > 300 && Math.abs(n - n0) < n0*.1 && !r.lost, `the ${k} loss: the model is drawn as before`, n0 + ' colours before, ' + n + ' after'); check(r.same && r.crowns===false && await size()===s0, `the ${k} loss: the same page, with the same choices and the same sharpness`, JSON.stringify(r)); }
  // the browser does not give the drawing back: the page loads itself again, twice at most, and then waits for the button
  const lose = () => p.evaluate(() => { window.__old = 1; window.__soul.R.getContext().getExtension('WEBGL_lose_context').loseContext(); });
  const fresh = ms => p.waitForFunction(() => !window.__old && window.__soul && !document.getElementById('load'), null, {timeout:ms}).then(() => true, () => false);
  for(const k of ['first', 'second']){ await lose(); check(await fresh(25000), `no drawing back, the ${k} time: the page loads itself again`); check(await p.evaluate(() => window.__soul.S.crowns===false && window.__soul.S.auto===false), `no drawing back, the ${k} time: the same choices`); }
  await lose(); check(!await fresh(7000), 'no drawing back, the third time: no endless loading'); await p.click('#again'); check(await fresh(25000), 'the button loads the model again'); check(await p.evaluate(() => window.__soul.S.crowns===false), 'the button: the same choices');
  // the browser refuses a new drawing right after the loss: a message that fits, and a button
  await p.addInitScript(() => { if(sessionStorage.getItem('no-gl')) HTMLCanvasElement.prototype.getContext = () => null; }); await p.evaluate(() => { sessionStorage.setItem('no-gl', '1'); location.reload(); }); await p.waitForSelector('#again', {timeout:20000});
  check(/עוד לא מחזיר/.test(await p.textContent('#load')), 'no new drawing right after a loss: the message says so'); await p.evaluate(() => sessionStorage.removeItem('no-gl')); await p.click('#again'); check(await fresh(25000), 'the button works there too');
  if(BACK) check(await p.evaluate(() => window.__early)===0, 'after coming back, too');
  // a function that holds a discard is called on its own, as float x=f(...): inside another call Windows' compiler fails, and the drawing is lost (28.12.2026)
  const src = require('fs').readFileSync(require('path').join(__dirname, '../../src/app.html'), 'utf8').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n'), calls = [...src.matchAll(/(.{0,24})\bbokeh\(/g)].map(m => m[1]).filter(x => !/float $/.test(x)); check(calls.length >= 5 && calls.every(x => /(float |, )\w+=$/.test(x)), 'the round points are written the way Windows can compile', JSON.stringify(calls));
  check(!errs.length, 'no errors', errs.join(' | '));
  await b.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
