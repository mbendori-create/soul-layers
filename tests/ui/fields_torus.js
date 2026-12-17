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

  // 1. torus buttons: two ways (up the vortex, both ends together), a card for each in the panel and a button for each in
  // the view row; each turns its own way on, and pressed again turns the field off. Over the model there is one round
  // button that goes round the states: off, up the vortex, both ends together, off.
  // a DOM click: with software rendering, real input events can wait longer than Playwright's timeout
  const tclick = id => p.evaluate(id => document.getElementById(id).click(), id);
  const torState = () => p.evaluate(() => { const c = document.getElementById('oTorus');
    return {on:window.__soul.S.torus, way:window.__soul.S.tdir, toast:document.getElementById('toast').textContent,
    up:[...document.querySelectorAll('[data-tor="up"]')].map(b => b.getAttribute('aria-pressed')),
    both:[...document.querySelectorAll('[data-tor="both"]')].map(b => b.getAttribute('aria-pressed')),
    cyc:{way:c.dataset.way, pressed:c.getAttribute('aria-pressed'), label:c.getAttribute('aria-label'),
      icon:[...c.querySelectorAll('svg')].filter(v => getComputedStyle(v).display !== 'none').map(v => v.getAttribute('class').split(' ').pop()).join()}}; });
  let ts = await torState();
  check(ts.up.length === 2 && ts.both.length === 2 && !ts.on, 'torus: a button for each way in the panel and in the view row, all off at the start', ts.up.length + '+' + ts.both.length);
  check(ts.cyc.way === 'off' && ts.cyc.pressed === 'false' && ts.cyc.icon === 't0' && ts.cyc.label.includes('לחיצה'),
    'torus: one round button over the model, off, with the plain torus icon', JSON.stringify(ts.cyc));
  const gone = await p.evaluate(() => ['oTorUp', 'oTorBoth'].filter(id => document.getElementById(id)).length);
  check(gone === 0, 'torus: the two old round buttons are gone');
  // the round buttons at the top: on the phone a column at the side, like + and -, clear of the vortex in the middle
  const ov = await p.evaluate(() => { const r = document.getElementById('ovTop').getBoundingClientRect(), n = [...document.querySelectorAll('#ovTop .ib')].filter(b => getComputedStyle(b).display !== 'none').length;
    return {l:Math.round(r.left), r:Math.round(r.right), t:Math.round(r.top), b:Math.round(r.bottom), w:innerWidth, n}; });
  if(MOBILE) check(ov.n === 3 && ov.r < ov.w*.2 && ov.b - ov.t > (ov.r - ov.l)*2.5, 'phone: the round buttons at the top stand in a column at the side, clear of the vortex', JSON.stringify(ov));
  else check(ov.n === 2 && ov.r - ov.l > ov.b - ov.t, 'desktop: the round buttons at the top stay in a row', JSON.stringify(ov));
  // the legend, when shown, keeps clear of them and of the sheet at the bottom
  await tclick('tLegend');
  const lg = await p.evaluate(() => { const L = document.getElementById('legend'), a = L.getBoundingClientRect(), b = document.getElementById('ovTop').getBoundingClientRect();
    return {hidden:L.hidden, n:L.querySelectorAll('[data-lg]').length, top:Math.round(a.top), bottom:Math.round(a.bottom), h:innerHeight,
      clear:a.top >= b.bottom || a.bottom <= b.top || a.left >= b.right || a.right <= b.left}; });
  check(!lg.hidden && lg.clear && (!MOBILE || lg.bottom < lg.h - 100), 'the legend keeps clear of the round buttons' + (MOBILE ? ' and of the sheet' : ''), JSON.stringify(lg));
  await tclick('tLegend');
  // the round button: off -> up -> both -> off
  await tclick('oTorus'); ts = await torState();
  check(ts.on && ts.way === 'up' && ts.cyc.way === 'up' && ts.cyc.pressed === 'true' && ts.cyc.icon === 't1' && ts.up.every(v => v==='true') && ts.both.every(v => v==='false')
    && ts.toast.includes('עולה בציר הוורטקס') && ts.toast.includes('לחיצה נוספת'), 'torus: round button, first press: up the vortex', JSON.stringify(ts.cyc));
  await tclick('oTorus'); ts = await torState();
  check(ts.on && ts.way === 'both' && ts.cyc.way === 'both' && ts.cyc.pressed === 'true' && ts.cyc.icon === 't2' && ts.both.every(v => v==='true') && ts.up.every(v => v==='false')
    && ts.toast.includes('שני הקצוות') && ts.toast.includes('מכבה'), 'torus: round button, second press: both ends together', JSON.stringify(ts.cyc));
  await tclick('oTorus'); ts = await torState();
  check(!ts.on && ts.cyc.way === 'off' && ts.cyc.pressed === 'false' && ts.cyc.icon === 't0' && [...ts.up, ...ts.both].every(v => v==='false') && ts.toast.includes('כבוי'),
    'torus: round button, third press: off', JSON.stringify(ts.cyc));
  // the named buttons
  await tclick(MOBILE ? 'vTorBoth' : 'bTorBoth'); ts = await torState();
  check(ts.on && ts.way==='both' && ts.both.every(v => v==='true') && ts.up.every(v => v==='false') && ts.cyc.way === 'both' && ts.toast.includes('שני הקצוות') && !ts.toast.includes('לחיצה נוספת'),
    'torus: "both ends together" turns on and lights only its buttons', ts.way + ' ' + ts.both + ' / ' + ts.up);
  await tclick(MOBILE ? 'bTorUp' : 'vTorUp'); ts = await torState();
  check(ts.on && ts.way==='up' && ts.up.every(v => v==='true') && ts.both.every(v => v==='false') && ts.cyc.way === 'up' && ts.toast.includes('עולה בציר הוורטקס'),
    'torus: "up the vortex" switches the way and stays on', ts.way + ' ' + ts.up + ' / ' + ts.both);
  await tclick('bTorUp'); ts = await torState();
  check(!ts.on && [...ts.up, ...ts.both].every(v => v==='false') && ts.cyc.way === 'off' && ts.toast.includes('כבוי'), 'torus: the lit button pressed again turns the field off');
  await tclick(MOBILE ? 'oTorus' : 'bTorUp');
  for(const v of ['body', 'all']){
    await p.evaluate(v => window.__soul.view(v), v); await settle();
    const vis = await p.evaluate(() => window.__soul.torObjs.filter(o => o.g.visible).length);
    check(vis >= 1, `torus: visible in the "${v}" view`, vis + ' tori');
  }
  await p.screenshot({path:path.join(OUT, TAG + '_torus_all.png')});

  // 1b. the pulse: a wave of light every breath while "light flow" is on, only the field's shape while it is off
  const flowBtn = () => p.evaluate(() => document.querySelector('[data-tg="flow"]').click());
  const pulseIs = (cmp, v) => p.waitForFunction(([cmp, v]) => { const t = window.__soul.TOR.pulse; return cmp==='>' ? t > v : t < v; }, [cmp, v], {timeout:180000}).then(() => true, () => false);
  check(await pulseIs('>', .9), 'torus: the pulse runs while light flow is on');
  const ph0 = await p.evaluate(() => window.__soul.TOR.ph);
  await p.evaluate(() => new Promise(r => { let k = 0; const f = () => (++k >= 3 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }));
  const tor = await p.evaluate(() => { const s = window.__soul, on = s.torObjs.filter(o => o.g.visible);
    return {ph:s.TOR.ph, dn:s.TOR.dn, fed:on.length > 0 && on.every(o => [o.l, o.p].every(m => m.uniforms.ph.value===s.TOR.ph && m.uniforms.dir.value.x===s.TOR.dn && m.uniforms.dir.value.y===1))}; });
  check(tor.ph >= 0 && tor.ph < 1 && tor.ph !== ph0, 'torus: the pulse moves with the breath', ph0.toFixed(3) + ' -> ' + tor.ph.toFixed(3));
  check(tor.fed, 'torus: every shown torus gets the breath and the weight of each pulse', 'down ' + tor.dn.toFixed(3));
  // "up the vortex" has no pulse from above; "both ends together" fades it in, and back to "up" fades it out again
  const dnIs = (cmp, v) => p.waitForFunction(([cmp, v]) => { const d = window.__soul.TOR.dn; return cmp==='>' ? d > v : d < v; }, [cmp, v], {timeout:180000}).then(() => true, () => false);
  check(await dnIs('<', .05), 'torus: "up the vortex" has no pulse down from above');
  await tclick('bTorBoth');
  check(await dnIs('>', .95), 'torus: "both ends together" adds the pulse down from the Creator above');
  await tclick('bTorUp');
  check(await dnIs('<', .05), 'torus: back to "up the vortex", the pulse from above fades out');
  await flowBtn();
  check(await pulseIs('<', .1), 'torus: light flow off leaves only the shape of the field');
  await flowBtn();
  check(await pulseIs('>', .5), 'torus: light flow on again brings the pulse back');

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
