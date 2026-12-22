// Checks the phone's back-history and how camera journeys end:
// - phone: an open explanation is one history entry; a journey, or several updates in the same moment after
//   deselecting, step back once only and never leave the page; reselecting at once keeps the entry; the back
//   button closes the explanation and stays on the page.
// - desktop: the three quality levels differ in sharpness and the high levels step down on a slow device; the
//   exploded view, "הכל ביחד" and the 360 button each end a journey properly, and the rotation-speed slider neither
//   ends it nor adds a second rotation; the exploded view shows all ten names without overlap at 150% name size on
//   screens 1100-1440 px wide, and frames the eggs again when the window size changes.
// Prints PASS/FAIL lines. Exit code 1 if anything failed.
//   node tests/ui/history_journeys.js            (desktop 1440x900)
//   MOBILE=1 node tests/ui/history_journeys.js   (phone 390x844)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const FILE = process.argv[2] || path.resolve(__dirname, '../../soul_architecture_360_pro.html');
const MODE = process.env.MOBILE ? 'phone' : 'desktop';
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, {recursive:true});
let failed = 0;
const check = (ok, what, extra='') => { if(!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + what + (extra ? '  ' + extra : '')); };
(async () => {
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const phone = MODE==='phone';
  const ctx = await b.newContext(phone ? {viewport:{width:390,height:844}, isMobile:true, hasTouch:true, deviceScaleFactor:1} : {viewport:{width:1440,height:900}});
  const p = await ctx.newPage(), errs = [], navs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if(m.type()==='error') errs.push(m.text().slice(0,200)); });
  // only navigations that leave the page count (pushState / back inside the page keep the same address)
  p.on('framenavigated', f => { if(f === p.mainFrame() && f.url() !== 'file://' + FILE + '#dbg') navs.push(f.url()); });
  await p.goto('file://' + FILE + '#dbg');
  await p.waitForFunction(() => !document.getElementById('load') && window.__soul, null, {timeout:180000});
  const nav0 = navs.length;
  const settle = (n = 3) => p.evaluate(n => new Promise(r => { const s = window.__soul, O = s.O; let k = 0;
    const f = () => { Object.assign(O, {d:O.td, th:O.tth, ph:O.tph, ty:O.tty}); if(s.S.creator) s.CRE.on = 1; if(s.S.explode) s.EX.f = 1; ++k >= n ? r() : requestAnimationFrame(f); }; f(); }), n);
  const click = sel => p.evaluate(sel => document.querySelector(sel).click(), sel);
  const hs = () => p.evaluate(() => ({st:history.state && history.state.soul, info:window.__soul.U.info, sel:window.__soul.S.sel && window.__soul.S.sel.t, hidden:document.getElementById('info').hidden}));

  if(phone){
    // 1. a layer's explanation is open, then a camera journey that deselects: one step back only
    await p.evaluate(() => window.__soul.select({t:'hila'}, true)); await p.waitForTimeout(800);
    check((await hs()).st==='info', 'phone: opening an explanation adds one history entry');
    await click('[data-view="out"]'); await p.waitForTimeout(1500);
    let h = await hs();
    check(navs.length===nav0, 'phone: a journey started over an open explanation stays on the page', navs.slice(nav0).join(' '));
    check(!h.st && !h.sel, 'phone: the explanation entry is gone, nothing selected', JSON.stringify(h));
    // 2. several updates in one moment after deselecting (what the old test did)
    await p.evaluate(() => window.__soul.select({t:'ruach'}, true)); await p.waitForTimeout(800);
    await p.evaluate(() => { const s = window.__soul; s.select(null); s.sync(); s.view('all'); }); await p.waitForTimeout(1500);
    h = await hs();
    check(navs.length===nav0 && !h.st, 'phone: deselect + updates in one moment step back once', JSON.stringify(h));
    // 3. deselect and select another layer in the same moment: the explanation is open, so its entry is back
    await p.evaluate(() => window.__soul.select({t:'neshama'}, true)); await p.waitForTimeout(800);
    await p.evaluate(() => { const s = window.__soul; s.select(null); s.select({t:'chaya'}, true); }); await p.waitForTimeout(1500);
    h = await hs();
    check(h.st==='info' && h.sel==='chaya' && !h.hidden, 'phone: reselecting at once keeps a history entry for the open explanation', JSON.stringify(h));
    // the phone's back button closes it and stays on the page
    await p.evaluate(() => history.back());
    await p.waitForFunction(() => document.getElementById('info').hidden, null, {timeout:15000}).catch(() => {});
    h = await hs();
    check(navs.length===nav0 && !h.info && h.hidden && !h.st, 'phone: the back button closes the explanation and stays on the page', JSON.stringify(h));
  } else {
    // 4. quality levels: distinct on a screen of pixel ratio 1, and a slow device steps the high levels down
    const q = await p.evaluate(() => window.__soul.QL.map(l => [l.min, l.max]));
    check(q[0][1] < q[1][1] && q[1][1] < q[2][1], 'desktop: the three levels have different sharpness', JSON.stringify(q));
    // software rendering is far below 20 frames a second, so it counts as a slow device. A step down needs two slow
    // checks of ten drawn frames each; a small window draws faster, and a busy machine can still take minutes
    await p.setViewportSize({width:640, height:480}); await p.waitForTimeout(800);
    for(const lv of [1, 2]){
      await click(`[data-ql="${lv}"]`);
      const pr0 = await p.evaluate(() => window.__soul.R.getPixelRatio());
      await p.waitForFunction(pr0 => window.__soul.R.getPixelRatio() < pr0 - .1, pr0, {timeout:240000, polling:1000}).catch(() => {});
      const pr1 = await p.evaluate(() => window.__soul.R.getPixelRatio());
      check(pr1 < pr0 - .1, `desktop: level ${lv} steps down on a slow device`, `${pr0.toFixed(2)} -> ${pr1.toFixed(2)}`);
    }
    await click('[data-ql="0"]'); await p.setViewportSize({width:1440, height:900}); await p.waitForTimeout(800);
    // 5. journeys and what stops them
    await p.evaluate(() => { const s = window.__soul; s.S.auto = true; s.sync(); });
    await click('[data-view="cine"]'); await settle(2);
    await click('#tExplode'); await settle(4);
    let st = await p.evaluate(() => { const s = window.__soul; return {cam:s.CAMA.on, ex:s.S.explode, auto:s.S.auto}; });
    check(st.cam===null && st.ex && st.auto===false, 'journey + exploded view: the journey stops and the row does not rotate', JSON.stringify(st));
    await click('#tExplode'); await settle(3);
    await click('[data-view="out"]'); await settle(2);
    await click('#bAll'); await settle(3);
    st = await p.evaluate(() => { const s = window.__soul; return {cam:s.CAMA.on, auto:s.S.auto}; });
    check(st.cam===null && st.auto===true, '"הכל ביחד" stops a journey', JSON.stringify(st));
    await click('[data-view="cine"]'); await settle(2);
    await p.evaluate(() => { const e = document.getElementById('sRot'); e.value = 2; e.dispatchEvent(new Event('input', {bubbles:true})); }); await settle(2);
    st = await p.evaluate(() => { const s = window.__soul; return {cam:s.CAMA.on, auto:s.S.auto}; });
    check(st.cam==='cine' && st.auto===false, 'rotation speed during the cinematic orbit adds no second rotation', JSON.stringify(st));
    await click('[data-tg="auto"]'); await settle(2);
    st = await p.evaluate(() => { const s = window.__soul; return {cam:s.CAMA.on, auto:s.S.auto, pressed:document.querySelector('[data-tg="auto"]').getAttribute('aria-pressed')}; });
    check(st.cam===null && st.auto===true && st.pressed==='true', 'the 360 button during a journey stops it and turns the rotation on', JSON.stringify(st));
    await p.evaluate(() => { const e = document.getElementById('sRot'); e.value = 1; e.dispatchEvent(new Event('input', {bubbles:true})); });
    // 6. exploded view, names at 150% on narrower desktop screens
    await p.evaluate(() => { const e = document.getElementById('sLab'); e.value = 1.5; e.dispatchEvent(new Event('input', {bubbles:true})); });
    await click('#tExplode'); await settle(3);
    for(const [w, h] of [[1100, 700], [1100, 800], [1180, 800], [1280, 720], [1440, 900]]){   // one row of eggs, except 1100x800 (two columns)
      await p.setViewportSize({width:w, height:h}); await p.waitForTimeout(600); await settle(4);
      const boxes = await p.evaluate(() => [...document.querySelectorAll('#labels .lab')].filter(e => +e.style.opacity > .5)
        .map(e => { const r = e.getBoundingClientRect(); return {t:e.textContent.trim(), l:r.left, r:r.right, y0:r.top, y1:r.bottom}; }));
      const hit = []; boxes.forEach((a, i) => boxes.slice(i+1).forEach(c => { if(a.l < c.r - 1 && c.l < a.r - 1 && a.y0 < c.y1 - 1 && c.y0 < a.y1 - 1) hit.push(a.t + ' / ' + c.t); }));
      check(boxes.length===10 && !hit.length, `exploded view at 150% names, ${w}x${h}: ten names, none overlap`, boxes.length + ' ' + hit.join(', '));
      // the camera frames the row again for the new size: every egg's centre is inside the picture
      const fr = await p.evaluate(() => { const s = window.__soul, V = s.cam.position.constructor, W = document.getElementById('cv').clientWidth;
        const xs = s.EXl().map(e => s.scr(new V(e.x, e.y, 0))[0]); return {td:s.O.td, fit:s.exFit(), min:Math.min(...xs), max:Math.max(...xs), W}; });
      check(Math.abs(fr.td - fr.fit) < fr.fit*.01 && fr.min > 0 && fr.max < fr.W, `exploded view ${w}x${h}: framed again for the new size, all eggs in the picture`,
        `eggs ${Math.round(fr.min)}..${Math.round(fr.max)} of ${fr.W}px`);
      if(w===1100 && h===700) await p.screenshot({path:path.join(OUT, 'desktop_exploded_150_1100x700.png')});
    }
  }
  check(!errs.length, 'no errors on the page', errs.slice(0,3).join(' | '));
  await b.close();
  console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
