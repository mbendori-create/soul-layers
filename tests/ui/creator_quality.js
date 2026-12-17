// Checks the Creator (two lights at the ends of the vortex and a ring of light around the model), the label ladder
// order, picture quality levels, high contrast, the tuning sliders and reset, the new camera views and the camera
// journeys. Prints PASS/FAIL lines and saves screenshots to tests/ui/out/. Exit code 1 if anything failed.
//   node tests/ui/creator_quality.js            (desktop 1440x900)
//   MOBILE=1 node tests/ui/creator_quality.js   (phone 390x844)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const FILE = process.argv[2] || path.resolve(__dirname, '../../soul_architecture_360_pro.html');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, {recursive:true});
const MOBILE = !!process.env.MOBILE, TAG = MOBILE ? 'phone' : 'desktop';
let failed = 0;
const check = (ok, what, extra='') => { if(!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + what + (extra ? '  ' + extra : '')); };
(async () => {
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx = await b.newContext(MOBILE ? {viewport:{width:390,height:844}, isMobile:true, hasTouch:true, deviceScaleFactor:1} : {viewport:{width:1440,height:900}});
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if(m.type()==='error') errs.push(m.text().slice(0,200)); });
  await p.goto('file://' + FILE + '#dbg');
  await p.waitForFunction(() => !document.getElementById('load') && window.__soul, null, {timeout:180000});
  // the camera and the fades move with time; jump them to their targets so a slow (software) renderer needs few frames
  const settle = (n = 3) => p.evaluate(n => new Promise(r => { const s = window.__soul, O = s.O; let k = 0;
    const f = () => { Object.assign(O, {d:O.td, th:O.tth, ph:O.tph, ty:O.tty}); if(s.S.creator) s.CRE.on = 1; ++k >= n ? r() : requestAnimationFrame(f); }; f(); }), n);
  const click = sel => p.evaluate(sel => document.querySelector(sel).click(), sel);
  const shown = () => p.evaluate(() => [...document.querySelectorAll('#labels .lab')].filter(e => +e.style.opacity > .5)
    .map(e => { const r = e.getBoundingClientRect(); return {t:e.textContent.trim(), l:r.left, r:r.right, y0:r.top, y1:r.bottom}; }));

  // 1. the Creator in the whole view: both lights, the ring, both names, the vortex reaching the lights
  await p.evaluate(() => window.__soul.view('all')); await settle(4);
  const cr = await p.evaluate(() => { const s = window.__soul; return {halo:s.crHalo.visible, src:s.crSrc.every(m => m.visible), y:s.CRE.y, H:s.vxm.uniforms.H.value}; });
  check(cr.halo && cr.src, 'Creator: both lights and the ring are drawn in the whole view');
  check(Math.abs(cr.H - cr.y) < 1, 'Creator: the vortex ends in the Creator\'s lights', `vortex ${cr.H.toFixed(1)}, lights ${cr.y.toFixed(1)}`);
  let labs = await shown();
  const crLabs = labs.filter(l => l.t==='הבורא').sort((a, c) => a.y0 - c.y0);
  check(crLabs.length===2, 'Creator: two "הבורא" names shown', String(crLabs.length));
  const H = await p.evaluate(() => document.getElementById('cv').clientHeight);
  check(crLabs.length===2 && crLabs[0].y0 < H*.3 && crLabs[1].y0 > H*.55, 'Creator: one name near the top, one near the bottom', crLabs.map(l => Math.round(l.y0)).join(', '));
  const hit = []; labs.forEach((a, i) => labs.slice(i+1).forEach(c => { if(a.l < c.r - 1 && c.l < a.r - 1 && a.y0 < c.y1 - 1 && c.y0 < a.y1 - 1) hit.push(a.t + ' / ' + c.t); }));
  check(!hit.length, 'labels: no two names overlap in the whole view', hit.join(', '));
  await p.screenshot({path:path.join(OUT, TAG + '_creator_all.png')});

  // 2. the ladder: outermost first, the blessing fields above the divine soul
  const lad = await p.evaluate(() => window.__soul.tierLabs.filter(L => L.on).sort((a, c) => a.y0 - c.y0).map(L => L.t.id));
  check(lad.indexOf('bracha') >= 0 && lad.indexOf('bracha') < lad.indexOf('elohit'), 'ladder: the blessing fields above the divine soul', lad.join(' > '));
  check(lad[0]==='elohut', 'ladder: the soul-divinity (∞) is the top name', lad[0]);
  check(!(await p.evaluate(() => document.documentElement.outerHTML.includes('שדות הבחירה'))), 'the choice fields are gone');

  // 3. selecting the Creator: explanation, list, legend, search
  await p.evaluate(() => window.__soul.select({t:'creator'}, true)); await settle();
  const txt = await p.evaluate(() => document.getElementById('info').innerText);
  check(txt.includes('הבורא') && txt.includes('נובע מהבורא'), 'Creator: the explanation says the vortex emanates from the Creator');
  check(await p.evaluate(() => !!document.getElementById('t-creator') && !!document.querySelector('#legend [data-lg="creator"]')), 'Creator: in the layer list and the legend');
  await p.evaluate(() => window.__soul.select(null)); await settle(2);

  // 4. picture quality levels
  for(const q of [1, 2, 0]){
    await click(`[data-ql="${q}"]`); await settle(2);
    const st = await p.evaluate(() => { const s = window.__soul; return {q:s.S.q, pr:s.R.getPixelRatio(), max:s.QL[s.S.q].max, pressed:[...document.querySelectorAll('[data-ql]')].map(b => b.getAttribute('aria-pressed')==='true')}; });
    check(st.q===q && st.pressed[q] && st.pressed.filter(Boolean).length===1, `quality: level ${q} selected and shown as pressed`);
    check(st.pr <= st.max + 1e-6 && st.pr >= .5, `quality: level ${q} pixel ratio ${st.pr.toFixed(2)} within its range (max ${st.max.toFixed(2)})`);
  }

  // 5. high contrast: the button says so, and it changes the page
  await click('#tContrast'); await settle(2);
  check(await p.evaluate(() => document.documentElement.classList.contains('hc') && document.getElementById('tContrast').textContent.includes('גבוהה')), 'high contrast: on, and the button is called "ניגודיות גבוהה"');
  await p.screenshot({path:path.join(OUT, TAG + '_high_contrast.png')});
  await click('#tContrast'); await settle(1);

  // 6. tuning sliders and reset
  for(const [id, v] of [['sShell', .5], ['sBody', 1.6], ['sSpeed', 2], ['sRot', 3], ['sLab', 1.4]])
    await p.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', {bubbles:true})); }, [id, v]);
  const sl = await p.evaluate(() => { const S = window.__soul.S; return {v:[S.shellOp, S.bodyOp, S.speed, S.rot, S.lab], fs:parseFloat(getComputedStyle(document.querySelector('#labels .lab span')).fontSize)}; });
  check(JSON.stringify(sl.v)===JSON.stringify([.5, 1.6, 2, 3, 1.4]), 'tuning: the five new sliders set their values', sl.v.join(','));
  check(sl.fs > 16, 'tuning: label size makes the names larger', sl.fs + 'px');
  await click('#tReset'); await settle(1);
  const rs = await p.evaluate(() => { const S = window.__soul.S; return [S.sep, S.cut, S.bright, S.shellOp, S.bodyOp, S.speed, S.rot, S.lab]; });
  check(JSON.stringify(rs)===JSON.stringify([1, 0, 1, 1, 1, 1, 1, 1]), 'tuning: reset returns every slider to its default', rs.join(','));

  // 7. camera views and journeys
  for(const [v, ph] of [['back', Math.PI/2], ['below', Math.PI-.14]]){
    await click(`[data-view="${v}"]`); await settle(2);
    const o = await p.evaluate(() => window.__soul.O.ph);
    check(Math.abs(o - ph) < .02, `camera: the "${v}" view`, o.toFixed(2));
  }
  for(const v of ['cine', 'out', 'in']){
    await click(`[data-view="${v}"]`); await settle(1);
    const on = await p.evaluate(() => window.__soul.CAMA.on);
    check(on===v, `camera journey "${v}" starts`);
    await p.evaluate(() => { window.__soul.CAMA.t += 40; }); await settle(2);
    const after = await p.evaluate(() => window.__soul.CAMA.on);
    check(v==='cine' ? after==='cine' : after===null, `camera journey "${v}" ${v==='cine' ? 'keeps going' : 'ends by itself'}`);
  }
  await click('[data-view="cine"]'); await settle(1);
  await click('[data-view="cine"]'); await settle(1);
  check(await p.evaluate(() => window.__soul.CAMA.on===null), 'camera journey: a second press stops it');
  await click('[data-view="cine"]'); await settle(1);
  await p.evaluate(() => window.__soul.select({t:'hila'}, true)); await settle(1);
  check(await p.evaluate(() => window.__soul.CAMA.on===null), 'camera journey: choosing a layer stops it');

  // 8. the Creator off: no lights, the vortex back to its own length
  await p.evaluate(() => { const s = window.__soul; s.select(null); s.S.creator = false; s.sync(); s.CRE.on = 0; s.view('all'); }); await settle(3);
  const off = await p.evaluate(() => { const s = window.__soul; return {halo:s.crHalo.visible, names:s.creatorLabs.some(L => L.on)}; });
  check(!off.halo && !off.names, 'Creator off: no ring, no lights, no names');

  check(!errs.length, 'no errors on the page', errs.slice(0,3).join(' | '));
  await b.close();
  console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
