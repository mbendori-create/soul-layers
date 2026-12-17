// Checks the torus field button, the outer fields (destiny 7, future 12, blessing 7, soul-divinity ∞), the Creator's tour stop,
// the quiz, the guided tour and the names in the exploded view. Prints PASS/FAIL lines and saves
// screenshots to tests/ui/out/. Exit code 1 if anything failed.
//   node tests/ui/fields_torus.js            (desktop 1440x900)
//   MOBILE=1 node tests/ui/fields_torus.js   (phone 390x844)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const FILE = process.argv[2] || path.resolve(__dirname, '../../soul_architecture_360_pro.html');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, {recursive:true});
const MOBILE = !!process.env.MOBILE, TAG = MOBILE ? 'phone' : 'desktop';
let failed = 0;
const check = (ok, what, extra='') => { if(!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + what + (extra ? '  ' + extra : '')); };
(async () => {
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx = await b.newContext(MOBILE ? {viewport:{width:390,height:844}, isMobile:true, hasTouch:true} : {viewport:{width:1440,height:900}});
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if(m.type()==='error') errs.push(m.text().slice(0,200)); });
  await p.goto('file://' + FILE + '#dbg');
  await p.waitForFunction(() => !document.getElementById('load') && window.__soul, null, {timeout:180000});
  // the camera and the fades move with time; jump them to their targets so a slow (software) renderer needs few frames
  const settle = () => p.evaluate(() => new Promise(r => { const s = window.__soul, O = s.O; let k = 0;
    const f = () => { Object.assign(O, {d:O.td, th:O.tth, ph:O.tph, ty:O.tty}); if(s.S.torus) s.TOR.on = 1; if(s.S.explode) s.EX.f = 1; ++k >= 3 ? r() : requestAnimationFrame(f); }; f(); }));

  // 1. torus button
  // a DOM click: with software rendering, real input events can wait longer than Playwright's timeout
  await p.evaluate(id => document.getElementById(id).click(), MOBILE ? 'oTorus' : 'bTorus');
  const pressed = await p.evaluate(() => ['bTorus','oTorus','vTorus'].map(id => document.getElementById(id).getAttribute('aria-pressed')));
  check(pressed.every(v => v==='true'), 'torus: all three torus buttons pressed', pressed.join(','));
  for(const v of ['body', 'all']){
    await p.evaluate(v => window.__soul.view(v), v); await settle();
    const vis = await p.evaluate(() => window.__soul.torObjs.filter(o => o.g.visible).length);
    check(vis >= 1, `torus: visible in the "${v}" view`, vis + ' tori');
  }
  await p.screenshot({path:path.join(OUT, TAG + '_torus_all.png')});

  // 2. counts in the layer list and the legend
  const lists = await p.evaluate(() => ({
    list:Object.fromEntries([...document.querySelectorAll('li.tier')].map(li => [li.id.slice(2), (li.querySelector('.ct')||{}).textContent])),
    legend:Object.fromEntries([...document.querySelectorAll('#legend [data-lg]')].map(b => [b.dataset.lg, b.querySelector('b').textContent]))}));
  const want = {goral:'7', elohit:'12', elohut:'∞', atid:'12', bracha:'7'};
  for(const [id, n] of Object.entries(want)) check(lists.list[id]===n && lists.legend[id]===n, `count of ${id} is ${n}`, `list ${lists.list[id]}, legend ${lists.legend[id]}`);

  // 3. explanations: the envelope-only fields say so, the soul-divinity is endless
  for(const [sel, must] of [[{t:'elohut'}, '∞'], [{t:'atid', b:4}, 'בלי גוף'], [{t:'bracha', b:1}, 'בלי גוף'], [{t:'goral', b:1}, 'בלי גוף']]){
    await p.evaluate(sel => window.__soul.select(sel, true), sel);
    const txt = await p.evaluate(() => document.getElementById('info').innerText);
    check(txt.includes(must), `explanation of ${sel.t}${sel.b!=null ? ' ' + (sel.b+1) : ''} mentions "${must}"`);
  }
  await p.evaluate(() => { const s = window.__soul; s.S.sel = null; s.sync(); });

  // 4. quiz: many questions, none broken
  const qz = await p.evaluate(() => { const s = window.__soul, bad = []; let n = 0;
    for(let r=0; r<30; r++){ s.QZ.seen.clear(); for(let i=0; i<60; i++){ const q = s.qMake(); if(!q) break; n++;
      if(/undefined|null|NaN/.test(q.q + q.opts.join()) || q.opts.length!==4 || !q.opts.includes(q.ans) || new Set(q.opts).size!==4) bad.push(q.q); } }
    return {n, bad}; });
  check(qz.n > 500 && !qz.bad.length, 'quiz: questions are well formed', qz.n + ' made, ' + qz.bad.length + ' broken ' + qz.bad.slice(0,2).join(' | '));

  // 5. guided tour reaches the outer fields
  const stops = await p.evaluate(async () => { const s = window.__soul, out = [];
    document.getElementById('bTour').click();
    for(let i=0; i<s.TOUR.length+2 && s.tour.tourI >= 0; i++){ if(s.S.sel) out.push(s.S.sel.t); s.tourStep(1); await new Promise(r => requestAnimationFrame(r)); }
    return out; });
  for(const id of ['goral','elohit','elohut','atid','bracha','creator']) check(stops.includes(id), `tour: stops at ${id}`);
  check(!stops.includes('bechira'), 'tour: no stop at the removed choice fields');

  // 6. exploded view: every name shows and no two names overlap
  await p.evaluate(() => window.__soul.setExplode(true)); await settle();
  const boxes = await p.evaluate(() => [...document.querySelectorAll('#labels .lab')].filter(e => +e.style.opacity > .5)
    .map(e => { const r = e.getBoundingClientRect(); return {t:e.textContent.trim(), l:r.left, r:r.right, y0:r.top, y1:r.bottom}; }));
  const hit = []; boxes.forEach((a, i) => boxes.slice(i+1).forEach(c => { if(a.l < c.r && c.l < a.r && a.y0 < c.y1 && c.y0 < a.y1) hit.push(a.t + ' / ' + c.t); }));
  check(boxes.length === 10, 'exploded view: ten names shown', String(boxes.length));
  check(!hit.length, 'exploded view: no names overlap', hit.join(', '));
  await p.screenshot({path:path.join(OUT, TAG + '_exploded.png')});

  check(!errs.length, 'no errors on the page', errs.slice(0,3).join(' | '));
  await b.close();
  console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
