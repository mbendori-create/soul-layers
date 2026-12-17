// Checks the Creator in the situations around it: search finds it first (with or without the article ה), "הבורא · מרחוק"
// works from the exploded view and from an isolated item, its names stay out of the model when seen from above, the whole
// view keeps the top name below the phone's buttons (portrait, tablet and landscape, where the model is not made smaller
// and the name moves aside from the round buttons instead), the ring moves smoothly when the camera tilts close by, the
// journey "out" shows the Creator even if it was off, and isolating the Creator leaves no layer names behind. In the
// exploded view, "מבט כולל" frames the whole row again and "תקריב גוף" leaves the exploded view. The Creator's names
// stand left of its lights, apart from the layer names on the right; "מלמטה" shows the Creator below, lit and named;
// "הבורא · מרחוק" is clearly farther than the whole view; high contrast brightens the figure; and on the phone no name
// hides under the zoom buttons (the lower crown's name moves to the crown's other side).
const crPos = () => window.__soul.creatorLabs.map(L => { if(!L.on) return null; const s = window.__soul, q = s.scr({x:0, y:L.sg*s.CRE.y, z:0});
  const r = L.el.getBoundingClientRect(), c = document.getElementById('cv').getBoundingClientRect(); return {left:L.el.classList.contains('flip'), right:r.right - c.left, lx:q[0]}; });
const zoomHits = () => { const z = document.getElementById('ovZoom').getBoundingClientRect(), out = [];
  document.querySelectorAll('.lab').forEach(el => { if(+getComputedStyle(el).opacity < .5) return; const r = el.getBoundingClientRect();
    if(r.width && r.left < z.right && r.right > z.left && r.top < z.bottom && r.bottom > z.top) out.push(el.textContent.trim()); }); return out; };
// Prints PASS/FAIL lines. Exit code 1 if anything failed.
//   node tests/ui/creator_views.js            (desktop 1440x900)
//   MOBILE=1 node tests/ui/creator_views.js   (phone 390x844, then a tablet 820x1180, then 844x390 landscape)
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
    // 1. search: the Creator's name, then Enter (real key presses: with software rendering they can wait for a slow frame)
    await click('#tSearch'); await p.waitForTimeout(300);
    await p.fill('#srchIn', 'הבורא', {timeout:180000}); await p.press('#srchIn', 'Enter', {timeout:180000}); await settle(2);
    const sel = await p.evaluate(() => window.__soul.S.sel);
    check(sel && sel.t==='creator', 'search: "הבורא" + Enter opens the Creator', JSON.stringify(sel));
    await p.evaluate(() => window.__soul.select(null)); await settle(1);
    await p.evaluate(() => { if(!document.getElementById('srchIn').offsetParent) document.getElementById('tSearch').click(); }); await p.waitForTimeout(300);
    await p.fill('#srchIn', 'בורא', {timeout:180000}); await p.press('#srchIn', 'Enter', {timeout:180000}); await settle(2);
    const sel2 = await p.evaluate(() => window.__soul.S.sel);
    check(sel2 && sel2.t==='creator', 'search: "בורא" (without ה) + Enter opens the Creator', JSON.stringify(sel2));
    await p.evaluate(() => window.__soul.select(null)); await settle(1);

    // 2a. exploded view: "מבט כולל" frames the whole row again, "תקריב גוף" leaves the exploded view
    await click('#tExplode'); await settle(2);
    await p.evaluate(() => { const O = window.__soul.O; O.td = O.d = O.d*.45; }); await settle(1);
    await click('[data-view="all"]'); await settle(3);
    let ex = await p.evaluate(() => { const s = window.__soul; return {ex:s.S.explode, td:+s.O.td.toFixed(2), fit:+s.exFit().toFixed(2)}; });
    check(ex.ex && Math.abs(ex.td - ex.fit) < ex.fit*.01, 'exploded view: "מבט כולל" frames the whole row again', JSON.stringify(ex));
    await click('[data-view="body"]'); await settle(3);
    ex = await p.evaluate(() => ({ex:window.__soul.S.explode}));
    check(!ex.ex, 'exploded view: "תקריב גוף" leaves the exploded view', JSON.stringify(ex));
    await click('[data-view="all"]'); await settle(3);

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

    // 3. from straight above the names are not drawn inside the model; from low below the Creator below is lit and named
    await click('[data-view="top"]'); await settle(4);
    check((await crLabs()).every(y => y===null), 'view "top": no Creator names inside the model');
    await click('[data-view="below"]'); await settle(4);
    const bl = await p.evaluate(() => { const s = window.__soul; return {ph:+s.O.ph.toFixed(2), below:s.creatorLabs[1].on}; });
    check(bl.below, 'view "below": the Creator below is shown with its name', JSON.stringify(bl));
    await click('[data-view="all"]'); await settle(4);
    check((await crLabs()).every(y => y!==null), 'whole view: both Creator names shown', JSON.stringify(await crLabs()));
    let cp = await p.evaluate(crPos);
    check(cp.every(c => c && c.left && c.right < c.lx), 'whole view: the Creator names stand left of the lights', JSON.stringify(cp));
    const fa = await p.evaluate(() => ({all:window.__soul.fitAll(), cr:window.__soul.fitCreator()}));
    check(fa.cr > fa.all*1.3, '"הבורא · מרחוק" is clearly farther than the whole view', fa.cr.toFixed(0) + ' vs ' + fa.all.toFixed(0));
    await click('#tContrast'); await settle(2);
    let fg = await p.evaluate(() => window.__soul.vm.uniforms.fg.value);
    await click('#tContrast'); await settle(2);
    const fg0 = await p.evaluate(() => window.__soul.vm.uniforms.fg.value);
    check(fg > 1.1 && fg0===1, 'high contrast: the figure gets brighter, and back to normal after', fg + ' / ' + fg0);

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
    await p.evaluate(() => { const s = window.__soul; s.ctlSheet.set('peek', false); s.view('all'); }); await p.waitForTimeout(600); await settle(4);
    let cp = await p.evaluate(crPos);
    check(cp.every(c => c && c.left && c.right < c.lx), 'phone: the Creator names stand left of the lights, apart from the layer names', JSON.stringify(cp));
    await p.evaluate(() => window.__soul.view('below')); await settle(4);
    check(await p.evaluate(() => window.__soul.creatorLabs[1].on), 'phone, view "below": the Creator below is shown with its name');
    // no name under the zoom buttons: the body close-up (the lower crown's name) and the Creator's card at half
    await p.evaluate(() => window.__soul.view('body')); await p.waitForTimeout(400); await settle(4);
    let zh = await p.evaluate(zoomHits);
    const crown = await p.evaluate(() => { const s = window.__soul; if(!s.S.crowns) return 'off'; const el = [...document.querySelectorAll('.lab')].find(e => e.textContent.trim()==='הכתר התחתון'); return el ? +getComputedStyle(el).opacity : 'none'; });
    check(!zh.length && (crown==='off' || crown > .5), 'phone body close-up: no name under the zoom buttons, the lower crown named', JSON.stringify({zh, crown}));
    await p.evaluate(() => { const s = window.__soul; s.view('all'); s.select({t:'creator'}, true); }); await p.waitForTimeout(300);
    await p.evaluate(() => { const s = window.__soul; if(s.infoSheet && s.infoSheet.set) s.infoSheet.set('half', false); }); await p.waitForTimeout(600); await settle(4);
    zh = await p.evaluate(zoomHits);
    check(!zh.length, 'phone, the Creator selected with its card at half: no name under the zoom buttons', JSON.stringify(zh));
    await p.evaluate(() => { const s = window.__soul; s.select(null); s.view('all'); }); await p.waitForTimeout(400); await settle(2);
    // a tablet held upright, the sheet at half
    await p.setViewportSize({width:820, height:1180}); await p.waitForTimeout(800);
    await p.evaluate(() => { const s = window.__soul; s.ctlSheet.set('half', false); s.view('all'); }); await p.waitForTimeout(600); await settle(4);
    let l = await crLabs();
    check(l[0]!==null && l[1]!==null && Math.min(l[0], l[1]) > 46, 'tablet half: both Creator names shown, the top one below the buttons', JSON.stringify(l));
    await p.evaluate(() => window.__soul.ctlSheet.set('peek', false));
    // landscape phone: the model keeps its size, and the names stay clear of the round buttons at the top, at any name size
    await p.setViewportSize({width:844, height:390}); await p.waitForTimeout(800);
    for(const lab of ['1', '1.5']){
      await p.evaluate(v => { const i = document.getElementById('sLab'); i.value = v; i.dispatchEvent(new Event('input', {bubbles:true})); window.__soul.view('all'); }, lab); await settle(4);
      const r = await p.evaluate(() => { const s = window.__soul, tn = Math.tan(20*Math.PI/180);
        const base = Math.max(s.fitR(s.tierOuter(s.OUTER), 1.35), s.crY()*1.1/(tn*.9)), b = document.getElementById('ovTop').getBoundingClientRect();
        const hit = s.creatorLabs.filter(L => L.on).map(L => L.el.getBoundingClientRect()).filter(a => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top).length;
        return {on:s.creatorLabs.filter(L => L.on).length, hit, td:+s.O.td.toFixed(1), base:+base.toFixed(1), y:s.creatorLabs.map(L => L.on ? Math.round(L.y0) : null)}; });
      check(r.on===2 && !r.hit, `landscape phone, names at ${lab}: both Creator names shown, none under the round buttons`, JSON.stringify(r));
      check(r.td <= r.base*1.03, `landscape phone, names at ${lab}: the whole view keeps the model's size`, r.td + ' vs ' + r.base);
    }
    await p.evaluate(() => { const i = document.getElementById('sLab'); i.value = '1'; i.dispatchEvent(new Event('input', {bubbles:true})); });
  }
  check(!errs.length, 'no errors on the page', errs.slice(0,3).join(' | '));
  await b.close();
  console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
