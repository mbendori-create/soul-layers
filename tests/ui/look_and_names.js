// Checks the look of the light and the names around the model, on a desktop and on phones, in one run:
//   1. the names do not jump beside the Creator's lights while the layers breathe (many zoom levels, two breaths each)
//   2. at name size 1.5 every name that is shown is whole, also the last one, on low screens too
//   3. the guided tour starts from the exploded view: the layers come back together first
//   4. at brightness 2, and with high contrast, the picture does not burn to white
//   5. the torus button looks different in each of its two ways
//   6. the text for screen readers speaks of the torus' breath only while it is seen
//   7. a phone on its side: the legend and the chip of the selection stand apart, and the legend scrolls
//   8. an installed app on a phone with a notch, the sheet half open: the Creator's name above is shown, beside the title
//   9. "צבעים בהירים וזוהרים" brings back the bright, glowing colours, a second press ends it, and the choice is kept
// For the checks of the names the clock is simulated and nothing is drawn, so thousands of frames take seconds.
// Prints PASS/FAIL lines. Exit code 1 if anything failed.
//   node tests/ui/look_and_names.js [html file]
const { chromium } = require('playwright');
const path = require('path');
const FILE = process.argv[2] || path.resolve(__dirname, '../../soul_architecture_360_pro.html');
let failed = 0;
const check = (ok, what, extra='') => { if(!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + what + (extra ? '  ' + extra : '')); };
const errs = [];

// opens the model. o.sim: a simulated clock and no drawing; o.safe: the height of a notch; o.data: a saved state
async function open(b, w, h, o = {}){
  const ctx = await b.newContext({viewport:{width:w, height:h}, isMobile:!!o.touch, hasTouch:!!o.touch, deviceScaleFactor:1, reducedMotion:o.reduce ? 'reduce' : 'no-preference'});
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if(m.type()==='error') errs.push(m.text().slice(0,200)); });
  if(o.safe){ const c = await ctx.newCDPSession(p); await c.send('Emulation.setSafeAreaInsetsOverride', {insets:{top:o.safe, topMax:o.safe, bottom:34, bottomMax:34}}); }
  if(o.data) await p.addInitScript(d => { window.claude = {hot:{data:d, snapshot:f => { window.__saved = f(); }}}; }, o.data);
  if(o.sim) await p.addInitScript(() => { let v; Object.defineProperty(window, '__soul', {configurable:true, get:() => v, set:x => { v = x; x.R.render = () => {}; }}); });
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window), pn = performance.now.bind(performance); let fake = false, now = 0, q = [];
    window.requestAnimationFrame = cb => { if(!fake) return raf(cb); q.push(cb); return q.length; }; performance.now = () => fake ? now : pn();
    window.__sim = {on(){ now = pn(); fake = true; }, step(ms = 1000/60){ now += ms; const l = q; q = []; for(const f of l) f(now); },
      run(n, ms){ const s = window.__soul; for(let k = 0; k < n; k++){ Object.assign(s.O, {d:s.O.td, th:s.O.tth, ph:s.O.tph, ty:s.O.tty}); s.CRE.on = s.S.creator && !s.S.explode ? 1 : 0; this.step(ms); } }}; });
  await p.goto('file://' + path.resolve(FILE) + '#dbg&hq', {timeout:180000});
  await p.waitForFunction(() => !document.getElementById('load') && window.__soul, null, {timeout:180000});
  if(o.sim){ await p.evaluate(() => window.__sim.on()); await p.waitForTimeout(100);
    if(o.touch && h > w) await p.evaluate(det => { window.__soul.ctlSheet.set(det, false); window.__sim.run(5, 50); }, o.det || 'peek'); }
  return p;
}
const size = (p, v) => p.evaluate(v => { const i = document.getElementById('sLab'); i.value = v; i.dispatchEvent(new Event('input', {bubbles:true})); }, v);

// 1. how often a name jumps (or blinks) in two breaths, after a first breath to settle
async function jumps(b){
  const one = async ([name, w, h, touch, det]) => { const p = await open(b, w, h, {touch, det, sim:true}); let n = 0; const where = [];
    for(const lab of [1, 1.5]){ await size(p, lab);
      const r = await p.evaluate(() => { const s = window.__soul, sim = window.__sim; s.view('all'); s.S.auto = false; s.S.speed = 2; const base = s.O.td; let sum = 0;
        for(let z = .42; z < 1.7; z += .05){ s.O.td = base*z; sim.run(40, 50); let last = null;
          for(let k = 0; k < 410; k++){ sim.step(1000/30); if(k < 140) continue;
            const cur = [...s.tierLabs, ...s.creatorLabs].map(L => L.on ? [L.x0, L.y0] : null);
            if(last) cur.forEach((c, j) => { const l = last[j]; if(!c !== !l || c && Math.hypot(c[0]-l[0], c[1]-l[1]) > 7) sum++; }); last = cur; } }
        s.S.speed = 1; return sum; });
      n += r; if(r) where.push(`${name} ${lab}: ${r}`); }
    await p.context().close(); return {n, where}; };
  const rs = await Promise.all([['desktop',1440,900,0], ['phone',390,844,1], ['small phone',320,568,1], ['phone on its side',568,320,1]].map(one));
  const n = rs.reduce((a, r) => a + r.n, 0);
  check(n <= 16, 'names: they do not jump beside the Creator\'s lights while the layers breathe', `${n} jumps in 208 views, two breaths each (before the fix: hundreds) ${rs.flatMap(r => r.where).join(', ')}`);
}

// 2. every name that is shown is whole
async function whole(b){
  const one = async ([name, w, h, touch, det]) => { const p = await open(b, w, h, {touch, det, sim:true}); await size(p, 1.5); const bad = []; let least = 99;
    for(const v of ['all', 'creator', 'hila']){ const r = await p.evaluate(v => { const s = window.__soul; s.view(v); s.S.auto = false; window.__sim.run(20, 50);
        const H = document.getElementById('cv').clientHeight - s.VV.b, on = [...s.tierLabs, ...s.creatorLabs].filter(L => L.on);
        return {n:s.tierLabs.filter(L => L.on).length, cut:on.filter(L => L.y0 < -.5 || L.y0 + 36 > H + .5).map(L => L.el.textContent + ' ' + Math.round(L.y0) + '+36 of ' + Math.round(H))}; }, v);
      if(v==='all') least = r.n; bad.push(...r.cut.map(c => v + ': ' + c)); }
    await p.context().close(); return {name, bad, least}; };
  const rs = await Promise.all([['desktop',1440,900,0], ['phone',390,844,1], ['phone, half',360,640,1,'half'], ['phone on its side',844,390,1], ['small phone on its side',568,320,1]].map(one));
  check(rs.every(r => !r.bad.length), 'names at size 1.5: every name shown is whole, the last one too', rs.map(r => `${r.name}: ${r.bad.join(' | ') || r.least + ' layers named'}`).join('; '));
  check(rs[0].least >= 9 && rs[3].least >= 8, 'names at size 1.5: no layer loses its name for lack of room on a desktop and on a phone on its side', `${rs[0].least}, ${rs[3].least}`);
}

// 3, 5, 6 on a desktop
async function desktop(b){
  const p = await open(b, 1280, 800, {sim:true});
  const step = (n, ms = 50) => p.evaluate(([n, ms]) => { for(let k = 0; k < n; k++) window.__sim.step(ms); }, [n, ms]);
  await p.evaluate(() => document.getElementById('tExplode').click()); await step(80);
  const a = await p.evaluate(() => ({ex:window.__soul.S.explode, f:window.__soul.EX.f}));
  await p.evaluate(() => document.getElementById('vTour').click()); await step(80);
  const t = await p.evaluate(() => { const s = window.__soul; return {ex:!!s.S.explode, f:s.EX.f, i:s.tour.tourI, btn:document.getElementById('vTour').getAttribute('aria-pressed'), exBtn:document.getElementById('tExplode').getAttribute('aria-pressed')}; });
  check(a.ex && a.f > .9 && !t.ex && t.f < .05 && t.i >= 0 && t.btn==='true' && t.exBtn==='false', 'tour: from the exploded view the layers come back together and the tour runs', JSON.stringify(t));
  await p.evaluate(() => document.getElementById('vTour').click()); await step(5);

  const look = () => p.evaluate(() => { const c = getComputedStyle(document.getElementById('oTorus')); return {way:document.getElementById('oTorus').dataset.way, bg:c.backgroundImage + c.backgroundColor, ink:c.color}; });
  const press = () => p.evaluate(() => document.getElementById('oTorus').click());
  const l0 = await look(); await press(); const l1 = await look(); await press(); const l2 = await look();
  check(l1.way==='up' && l2.way==='both' && l0.bg!==l1.bg && l1.bg!==l2.bg && /gradient/.test(l2.bg), 'torus button: "both ends" is gold, unlike "rising along the axis"', `${l1.bg.slice(0, 40)} / ${l2.bg.slice(0, 60)}`);

  const text = () => p.evaluate(() => document.getElementById('cvDesc').textContent), tg = k => p.evaluate(k => document.querySelector(`[data-tg="${k}"]`).click(), k), says = async () => (await text()).includes('בכל נשימה');
  const both = [await says()]; await tg('breath'); both.push(await says()); await tg('breath'); await tg('flow'); both.push(await says()); await tg('flow'); both.push(await says());
  const still = await text(); await p.emulateMedia({reducedMotion:'reduce'}); await p.waitForTimeout(60); both.push(await says()); const quiet = await text(); await p.emulateMedia({reducedMotion:'no-preference'});
  check(JSON.stringify(both)==='[true,false,false,true,false]' && quiet.includes('שדה טורוס, שני הקצוות יחד.') && still.includes('נפגש בלב'), 'screen readers: the breath of the torus is told only with breathing and light flow on, and without reduced motion', JSON.stringify(both));
  await p.context().close();
}

// 7. a phone on its side
async function side(b){
  const p = await open(b, 844, 390, {touch:1, sim:true});
  const r = await p.evaluate(() => { const s = window.__soul; s.S.legend = true; s.sync(); s.select({t:'neshama'}, false); window.__sim.run(20, 50); document.querySelector('#info .x')?.click(); window.__sim.run(5, 50);
    const box = id => { const r = document.getElementById(id).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }, g = box('legend'), c = box('selChip'), cs = getComputedStyle(document.getElementById('legend'));
    return {g, c, hid:document.getElementById('selChip').hidden, over:g[0] < c[2] && g[2] > c[0] && g[1] < c[3] && g[3] > c[1], scroll:cs.overflowY, max:cs.maxHeight}; });
  check(!r.hid && r.c[2] > r.c[0] && !r.over && r.g[1] >= 0 && r.g[3] <= 390 && r.scroll==='auto' && r.max!=='none', 'phone on its side: the legend and the chip of the selection stand apart, and the legend scrolls', JSON.stringify(r));
  await p.context().close();
}

// 8. an installed app on a phone with a notch
async function notch(b){
  const one = async ([name, w, h, safe]) => { const p = await open(b, w, h, {touch:1, safe, sim:true, det:'half'}); const out = [];
    for(const lab of [1, 1.5]){ await size(p, lab); out.push(await p.evaluate(() => { const s = window.__soul; s.view('all'); s.S.auto = false; window.__sim.run(30, 50);
      const q = ['cmpTitle', 'ovTop'].map(id => document.getElementById(id).getBoundingClientRect()), L = s.creatorLabs.map(l => l.on && l.el.getBoundingClientRect());
      return {on:L.every(Boolean), top:L[0] && Math.round(L[0].top), over:L.some(r => r && q.some(o => r.left < o.right && r.right > o.left && r.top < o.bottom && r.bottom > o.top))}; })); }
    await p.context().close(); return {name, safe, out}; };
  const rs = await Promise.all([['393x852',393,852,59], ['375x812',375,812,50], ['390x844',390,844,0]].map(one));
  check(rs.every(r => r.out.every(o => o.on && !o.over && o.top >= r.safe)), 'phone with a notch, half-open sheet: both names of the Creator are shown, clear of the status bar, the title and the buttons', rs.map(r => `${r.name}: ${r.out.map(o => o.on ? o.top : 'missing').join('/')}`).join('; '));
}

// 4 and 9: these draw the model
async function light(b){
  const p = await open(b, 720, 480, {data:{glow:false}});
  // how much of the picture is white (every channel above 240), and how bright and how colourful it is
  const pic = js => p.evaluate(js => new Promise(res => { const s = window.__soul; Object.assign(s.S, {bright:1, hc:false, auto:false, breath:false}); (new Function('s', js))(s); s.S.auto = false; s.sync(); let k = 0;
    const f = () => { Object.assign(s.O, {d:s.O.td, th:s.O.tth, ph:s.O.tph, ty:s.O.tty}); s.CRE.on = 1; s.settle(); if(++k < 4) return requestAnimationFrame(f);
      s.R.render(s.scene, s.cam); const v = s.R.domElement, c = document.createElement('canvas'), w = c.width = v.width, h = c.height = v.height, g = c.getContext('2d'); g.drawImage(v, 0, 0);
      const d = g.getImageData(0, 0, w, h).data; let wh = 0, sum = 0, col = 0; for(let i = 0; i < d.length; i += 4){ const hi = Math.max(d[i], d[i+1], d[i+2]), lo = Math.min(d[i], d[i+1], d[i+2]); col += hi ? (hi - lo)/hi : 0; if(Math.min(d[i], d[i+1], d[i+2]) >= 240) wh++; sum += d[i]*.2126 + d[i+1]*.7152 + d[i+2]*.0722; }
      res({white:+(400*wh/d.length).toFixed(2), mean:+(4*sum/d.length).toFixed(1), depth:+(400*col/d.length).toFixed(1)}); }; requestAnimationFrame(f); }), js);
  const all1 = await pic("s.view('all');"), all2 = await pic("s.S.bright=2; s.view('all');"), hila2 = await pic("s.S.bright=2; s.view('hila');"), hc2 = await pic("s.S.bright=2; s.S.hc=true; s.view('hila');");
  check(all2.white < 6 && hila2.white < 6 && hc2.white < 6, 'brightness 2: the picture does not burn to white, with high contrast too', `whole view ${all2.white}%, hila ${hila2.white}%, hila with high contrast ${hc2.white}% (before the fix about 20%)`);
  check(all2.mean > all1.mean*1.08, 'brightness 2: still clearly brighter than brightness 1', `${all1.mean} -> ${all2.mean}`);

  const st = () => p.evaluate(() => ({on:window.__soul.S.glow, btn:document.getElementById('tGlow').getAttribute('aria-pressed'), name:document.getElementById('tGlow').textContent, saved:window.__saved && window.__saved.glow, toast:document.getElementById('toast').textContent}));
  const deep = await pic("s.view('hila');"); await p.evaluate(() => document.getElementById('tGlow').click()); const g1 = await st(), glow = await pic("s.view('hila');"), glow2 = await pic("s.S.bright=2; s.view('hila');");
  await p.evaluate(() => document.getElementById('tGlow').click()); const g0 = await st(), back = await pic("s.view('hila');");
  check(g1.on && g1.btn==='true' && g1.saved===true && g1.name==='צבעים בהירים וזוהרים' && !g0.on && g0.btn==='false' && g0.saved===false, '"bright, glowing colours": the button turns the look on and off, and the choice is kept', JSON.stringify([g1.btn, g1.saved, g0.btn, g0.saved]));
  // the grid lines are as strong in both looks, so the light of the two is close; what sets them apart is the depth of the colours
  check(glow.mean > deep.mean*1.03 && glow.depth < deep.depth*.95 && Math.abs(back.mean - deep.mean) < deep.mean*.03 && Math.abs(back.depth - deep.depth) < deep.depth*.03,
    '"bright, glowing colours": the light is brighter and the colours are lighter with it, and the deep colours come back after it', `light ${deep.mean} -> ${glow.mean} -> ${back.mean}, depth of colour ${deep.depth}% -> ${glow.depth}% -> ${back.depth}%`);
  check(glow2.white < 9 && glow2.mean > glow.mean*1.04, '"bright, glowing colours" at brightness 2: brighter still, and the colours are not lost in white', `${glow2.white}% white, ${glow.mean} -> ${glow2.mean}`);
  await p.context().close();
  const q = await open(b, 390, 844, {touch:1, sim:true, data:{glow:true}});
  check(await q.evaluate(() => window.__soul.S.glow && document.getElementById('tGlow').getAttribute('aria-pressed')==='true'), '"bright, glowing colours": a saved choice comes back when the page opens');
  await q.context().close();
}

(async () => {
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  await jumps(b); await whole(b); await desktop(b); await side(b); await notch(b); await light(b);
  check(!errs.length, 'no errors on the page', errs.slice(0,3).join(' | '));
  await b.close();
  console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
