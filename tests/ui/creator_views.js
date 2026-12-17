// Checks the Creator in the situations around it: search finds it first, "הבורא · מרחוק" works from the exploded view
// and from an isolated item, its names stay out of the model when seen from above, the whole view keeps the top name
// below the phone's buttons (portrait and landscape), the ring moves smoothly when the camera tilts close by, the journey
// "out" shows the Creator even if it was off, and isolating the Creator leaves no layer names behind.
// Prints PASS/FAIL lines. Exit code 1 if anything failed.
//   node tests/ui/creator_views.js            (desktop 1440x900)
//   MOBILE=1 node tests/ui/creator_views.js   (phone 390x844, then 844x390 landscape)
const { chromium } = require('playwright');
const path = require('path');
const FILE = process.argv[2] || path.resolve(__dirname, '../../soul_architecture_360_pro.html');
const MOBILE = !!process.env.MOBILE;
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
  const settle = (n = 3) => p.evaluate(n => new Promise(r => { const s = window.__soul, O = s.O; let k = 0;
    const f = () => { Object.assign(O, {d:O.td, th:O.tth, ph:O.tph, ty:O.tty}); if(s.S.creator && !s.S.explode) s.CRE.on = 1; if(s.S.explode) s.EX.f = 1; else s.EX.f = 0; ++k >= n ? r() : requestAnimationFrame(f); }; f(); }), n);
  const click = sel => p.evaluate(sel => document.querySelector(sel).click(), sel);
  const crLabs = () => p.evaluate(() => window.__soul.creatorLabs.map(L => L.on ? Math.round(L.y0) : null));

  if(!MOBILE){
    // 1. search: the Creator's name, then Enter
    await click('#tSearch'); await p.waitForTimeout(300);
    await p.fill('#srchIn', 'הבורא'); await p.press('#srchIn', 'Enter'); await settle(2);
    const sel = await p.evaluate(() => window.__soul.S.sel);
    check(sel && sel.t==='creator', 'search: "הבורא" + Enter opens the Creator', JSON.stringify(sel));
    await p.evaluate(() => window.__soul.select(null)); await settle(1);

    // 2. "הבורא · מרחוק" from the exploded view and from an isolated layer
    await click('#tExplode'); await settle(2);
    await click('[data-view="creator"]'); await settle(4);
    let st = await p.evaluate(() => { const s = window.__soul; return {ex:s.S.explode, on:s.crSrc[0].visible, labs:s.creatorLabs.filter(L => L.on).length}; });
    check(!st.ex && st.on && st.labs===2, '"הבורא · מרחוק" from the exploded view shows the Creator', JSON.stringify(st));
    await p.evaluate(() => window.__soul.select({t:'hila'}, true)); await settle(2);
    await click('#tIso'); await settle(2);
    await click('[data-view="creator"]'); await settle(4);
    st = await p.evaluate(() => { const s = window.__soul; return {iso:s.S.iso, on:s.crSrc[0].visible, labs:s.creatorLabs.filter(L => L.on).length}; });
    check(!st.iso && st.on && st.labs===2, '"הבורא · מרחוק" from an isolated layer shows the Creator', JSON.stringify(st));
    await p.evaluate(() => { window.__soul.select(null); window.__soul.view('all'); }); await settle(3);

    // 3. from above and from below the names are not drawn inside the model; from the side they are
    for(const v of ['top', 'below']){ await click(`[data-view="${v}"]`); await settle(4);
      check((await crLabs()).every(y => y===null), `view "${v}": no Creator names inside the model`); }
    await click('[data-view="all"]'); await settle(4);
    check((await crLabs()).every(y => y!==null), 'whole view: both Creator names shown', JSON.stringify(await crLabs()));

    // 5. the ring moves smoothly while the camera tilts close by
    const cys = await p.evaluate(async () => { const s = window.__soul, out = [];
      s.O.td = s.O.d = 200; s.CRE.on = 1;
      for(let ph = .80; ph <= .87; ph += .005){ s.O.tph = s.O.ph = ph;
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); out.push(+s.crHaloMat.uniforms.cy.value.toFixed(1)); }
      return out; });
    const jump = Math.max(...cys.slice(1).map((c, i) => Math.abs(c - cys[i])));
    check(jump < 40, 'ring: no jump while the camera tilts close by', `largest step ${jump.toFixed(1)} (${cys.join(', ')})`);
    await click('[data-view="all"]'); await settle(3);

    // 7. the journey out shows the Creator even when it was switched off
    await p.evaluate(() => { const s = window.__soul; s.S.creator = false; s.sync(); });
    await click('[data-view="out"]'); await settle(1);
    st = await p.evaluate(() => ({cam:window.__soul.CAMA.on, creator:window.__soul.S.creator}));
    check(st.cam==='out' && st.creator, 'journey "out": the Creator is turned on for it', JSON.stringify(st));
    await click('[data-view="out"]'); await settle(1);

    // 8. isolating the Creator leaves no layer names
    await p.evaluate(() => window.__soul.select({t:'creator'}, true)); await settle(2);
    await click('#tIso'); await settle(3);
    const lad = await p.evaluate(() => window.__soul.tierLabs.filter(L => L.on).length);
    check(lad===0, 'isolating the Creator: no layer names left in the ladder', String(lad));
    await click('#tIso'); await p.evaluate(() => window.__soul.select(null)); await settle(2);
  } else {
    // 4. phone: the whole view keeps the top Creator name below the buttons, with the sheet at peek and at half
    for(const det of ['peek', 'half']){
      await p.evaluate(det => { const s = window.__soul; s.ctlSheet.set(det, false); s.view('all'); }, det); await p.waitForTimeout(600); await settle(4);
      const l = await crLabs(), H = await p.evaluate(() => document.getElementById('cv').clientHeight);
      check(l[0]!==null && l[1]!==null && Math.min(l[0], l[1]) > 46, `phone ${det}: both Creator names shown, the top one below the buttons`, JSON.stringify(l) + ' of ' + H);
    }
    await p.evaluate(() => window.__soul.ctlSheet.set('peek', false));
    // landscape phone: names clear of the top button band
    await p.setViewportSize({width:844, height:390}); await p.waitForTimeout(800);
    await p.evaluate(() => window.__soul.view('all')); await settle(4);
    const l = await crLabs();
    check(l[0]!==null && l[1]!==null && Math.min(l[0], l[1]) >= 44, 'landscape phone: both Creator names shown, clear of the top buttons', JSON.stringify(l));
  }
  check(!errs.length, 'no errors on the page', errs.slice(0,3).join(' | '));
  await b.close();
  console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
