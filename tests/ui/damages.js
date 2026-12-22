// Checks the forms of damage ("צורות פגיעה"), on a desktop and on a phone, in one run:
//   1. the folder stands under the protections, closed, with nothing shown; four groups, 36 numbered forms
//   2. each of the 36 forms goes on and off by its button, is seen in the picture, opens its card, and leaves nothing behind
//   3. the names of the parts of each form stand beside it: whole, apart from each other, on a desktop and on a phone
//   4. show all / hide all in every group, and the button that turns everything off
//   5. before treatment / the process of repair / after treatment: the wave cleans every form, and the picture after it is the healthy one
//   6. the guided tour of the forms, with the elements of creation at its end: every step, stopping it, and what was shown before it comes back
//   7. previous / next, search, isolation, the exploded view and the quiz, a saved state, reduced motion
//      and every way out of the tour of the forms: its forms go, and the user's own come back
//   8. an older browser, which has only WebGL1: every form is drawn, with no error in the shaders
// For the checks of the buttons and names the clock is simulated and nothing is drawn; for the pictures the clock stands still, so that two pictures can be compared.
// Prints PASS/FAIL lines. Exit code 1 if anything failed.
//   node tests/ui/damages.js [html file]
const { check, errs, launch, open, run } = require('../sim.js');
const ids = p => p.evaluate(() => window.__soul.DMG.map(d => d.id));

// 1. the folder
async function folder(b){
  const p = await open(b, 1280, 800);
  const r = await p.evaluate(() => { const s = window.__soul, $ = q => document.querySelector(q), all = q => [...document.querySelectorAll(q)], box = $('#dBox'), fold = $('#secDmg').parentElement;
    const o = {under:!!($('#pOff').compareDocumentPosition(fold) & Node.DOCUMENT_POSITION_FOLLOWING), title:$('#secDmg').textContent, closed:box.hidden && $('[data-dfold=all]').getAttribute('aria-expanded')==='false', on:s.DMG.filter(d => s.S.dmg[d.id]).length, objs:Object.keys(s.dmgObjs).length};
    $('[data-dfold=all]').click(); o.open = !box.hidden && s.DGROUPS.every(g => $('#dg-' + g.id).hidden);
    s.DGROUPS.forEach(g => $(`[data-dfold=${g.id}]`).click()); o.groups = s.DGROUPS.map(g => [g.name, $('#dg-' + g.id).querySelectorAll('[data-dmg]').length, !$('#dg-' + g.id).hidden]);
    o.names = all('[data-dmg]').map(x => x.textContent.trim()); o.right = s.DMG.every((d, i) => d.n===i + 1 && o.names[i]===`${d.n} · ${d.name}` && d.txt.length > 40 && d.parts.length);
    o.modes = all('[data-dmode]').map(x => x.textContent + (x.getAttribute('aria-pressed')==='true' ? '*' : '')); o.count = $('#dCount').textContent; return o; });
  check(r.under && r.title.includes('צורות פגיעה') && r.closed && !r.on && !r.objs && r.count.includes('כבויות'), 'the folder "צורות פגיעה" stands under the protections, closed, and every form is off', r.count);
  check(r.open && JSON.stringify(r.groups.map(g => g[1]))==='[18,3,7,8]' && r.groups.every(g => g[2]) && r.names.length===36 && r.right, '36 numbered forms in four groups: 18, 3, 7 and 8', r.groups.map(g => g[0]).join(', '));
  check(r.modes.join('|')==='לפני טיפול*|תהליך שיקום וניקוי|אחרי טיפול', 'three states: before treatment (chosen), the process of repair, after treatment');
  // the state of the treatment asks for a form first
  const t = await p.evaluate(() => { document.querySelector('[data-dmode=restore]').click(); return {m:window.__soul.S.dmode, toast:document.getElementById('toast').textContent}; });
  check(t.m==='before' && t.toast.includes('בחרו קודם'), 'the process of repair with no form chosen: a word of explanation, and nothing else happens');
  await p.context().close();
}

// 2. each form by its button, with pictures: `part` of `of` equal shares, on a desktop and on a phone. Each share has a browser of its own: the pages of one browser wait for each other when they draw
async function each(part, of, w, h, touch){
  const b = await launch(), p = await open(b, w, h, {draw:true, touch}), list = (await ids(p)).filter((_, i) => i % of===part), bad = []; let least = [1e9, ''];
  await p.evaluate(() => { const s = window.__soul; window.__still = () => { s.view('all'); s.S.auto = false; s.O.tth = .55; return window.__sim.shot(); }; window.__still(); window.__h0 = window.__still(); });
  for(const id of list){
    const r = await p.evaluate(id => { const s = window.__soul, sim = window.__sim, btn = document.querySelector(`[data-dmg="${id}"]`), d = s.DMG.find(x => x.id===id), info = document.getElementById('info'), o = {};
      btn.click(); s.S.auto = false; const a = sim.shot(), g = s.dmgObjs[id] && s.dmgObjs[id].g; let seen = false; if(g) g.traverseVisible(m => { if(m.isMesh || m.isPoints || m.isLineSegments) seen = true; });
      o.on = s.S.dmg[id] && btn.getAttribute('aria-pressed')==='true' && s.S.sel.d===id && !!g && g.visible && (seen || !g.children.length);
      o.card = !info.hidden && info.querySelector('h2').textContent===d.name && info.textContent.includes(`צורת פגיעה ${d.n} מתוך 36`) && d.parts.every(x => info.textContent.includes(x)) && info.textContent.includes('לא תיאור רפואי');
      s.S.dmg[id] = false; const z = sim.shot(); o.px = +(100*sim.diff(a, z)/(a.length/4)).toFixed(2); s.S.dmg[id] = true;                // the same view without the form
      btn.click(); s.S.auto = false; sim.shot(); o.off = !s.S.dmg[id] && btn.getAttribute('aria-pressed')==='false' && !s.S.sel && !g.visible; return o; }, id);
    if(!(r.on && r.card && r.off && r.px > .05)) bad.push(id + ' ' + JSON.stringify(r)); if(r.px < least[0]) least = [r.px, id];
  }
  const clean = await p.evaluate(() => window.__sim.diff(window.__h0, window.__still(), 3));
  await b.close(); return {n:list.length, bad, least, clean};
}
async function forms(){
  const r = await Promise.all([[0, 2, 720, 480, 0], [1, 2, 720, 480, 0], [0, 2, 360, 640, 1], [1, 2, 360, 640, 1]].map(a => each(...a))), d = r.slice(0, 2), m = r.slice(2);
  for(const [name, rs] of [['desktop', d], ['phone', m]]){
    const bad = rs.flatMap(r => r.bad), n = rs.reduce((a, r) => a + r.n, 0), l = rs.map(r => r.least).sort((x, y) => x[0] - y[0])[0];
    check(n===36 && !bad.length, `${name}: each of the 36 forms goes on, is seen, has its card, and goes off`, bad.slice(0, 4).join(' | ') || `the smallest one covers ${l[0]}% of the picture (${l[1]})`);
    check(rs.every(r => r.clean===0), `${name}: after all of them the healthy model is exactly as it was`, rs.map(r => r.clean + ' pixels differ').join(', '));
  }
}

// 3. the names of the parts
async function names(b){
  const one = async ([name, w, h, touch, lab]) => { const p = await open(b, w, h, {touch}), bad = [];
    if(lab) await p.evaluate(v => { const i = document.getElementById('sLab'); i.value = v; i.dispatchEvent(new Event('input', {bubbles:true})); }, lab);
    for(const id of await ids(p)){ const r = await p.evaluate(id => { const s = window.__soul, sim = window.__sim, d = s.DMG.find(x => x.id===id); s.select(null, false); for(const k in s.S.dmg) s.S.dmg[k] = false; s.S.dmg[id] = true; s.select({d:id}, true); s.S.auto = false; s.settle(); sim.run(24, 50);
        return sim.names(d.lab || d.parts); }, id);
      if(r.n < r.of || r.out.length) bad.push(id + ': ' + (r.out.join('; ') || `${r.n} of ${r.of} names`)); }
    await p.context().close(); return {name, bad}; };
  const rs = await Promise.all([['desktop',1440,900,0], ['desktop, names at 1.5',1280,720,0,1.5], ['phone',390,844,1], ['phone on its side',844,390,1], ['a low desktop',1100,640,0]].map(one));
  for(const r of rs) check(!r.bad.length, `names of the parts, ${r.name}: all of them are shown, whole and apart`, r.bad.slice(0, 6).join(' | '));
}

// 4. show all, hide all, all off
async function groups(b){
  const p = await open(b, 1280, 800);
  const r = await p.evaluate(() => { const s = window.__soul, sim = window.__sim, $ = q => document.querySelector(q), on = () => s.DMG.filter(d => s.S.dmg[d.id]), out = [];
    for(const g of s.DGROUPS){ $(`[data-dall=${g.id}]`).click(); s.settle(); sim.run(3, 50); const a = on(), n = s.DMG.filter(d => d.g===g.id).length; const shown = a.every(d => s.dmgObjs[d.id] && s.dmgObjs[d.id].g.visible);
      const txt = $(`[data-dcnt=${g.id}]`).textContent; $(`[data-dnone=${g.id}]`).click(); s.settle(); sim.run(2, 50); out.push(a.length===n && a.every(d => d.g===g.id) && shown && txt===`${n} מוצגות מתוך ${n}` && !on().length); }
    s.DGROUPS.forEach(g => $(`[data-dall=${g.id}]`).click()); s.settle(); sim.run(3, 50); const all = on().length, c = $('#dCount').textContent; $('#dOff').click(); s.settle(); sim.run(3, 50);
    return {out, all, c, off:!on().length && Object.values(s.dmgObjs).every(o => !o.g.visible)}; });
  check(r.out.every(Boolean), 'every group: "הצגת הכל" shows all its forms and no others, "הסתרת הכל" hides them', JSON.stringify(r.out));
  check(r.all===36 && r.c==='36 מוצגות מתוך 36' && r.off, 'all 36 together, and one button that turns them all off', r.c);
  // every torn place of the vortex gets its gap, also with all the forms together: three of the blocks between the generations, three of the disconnection, two of the tears, two of the distortion, one missing, one below, one of the collapse
  const g = await p.evaluate(() => { const s = window.__soul, $ = q => document.querySelector(q), n = () => { s.settle(); window.__sim.run(3, 50); return s.DM.gaps; }; $('[data-dall=vortex]').click(); const v = n(); s.DGROUPS.forEach(g => $(`[data-dall=${g.id}]`).click()); const a = n(); $('#dOff').click(); return [v, a, n()]; });
  check(g.join()==='12,13,0', 'the vortex is broken at every place that the forms ask for, also when all are shown together', JSON.stringify(g));
  await p.context().close();
  // on a phone: the group is framed for the picture that is left when the sheet has gone down, wherever the sheet stood
  const m = await open(b, 390, 844, {touch:1});
  const f = await m.evaluate(() => { const s = window.__soul, bad = []; for(const g of s.DGROUPS){ const d = ['peek','half','full'].map(k => { s.ctlSheet.set(k, false); window.__sim.run(2, 50); document.querySelector(`[data-dall=${g.id}]`).click(); window.__sim.run(2, 50); const v = +s.O.td.toFixed(2); document.querySelector(`[data-dnone=${g.id}]`).click(); return v; }); if(d.some(x => x!==d[0])) bad.push(g.id + ' ' + d.join('/')); } return bad; });
  check(!f.length, 'phone: "הצגת הכל" frames the group in the same way from a low, a half open and a full sheet', f.join(', '));
  await m.context().close();
}

// 5. the three states of the treatment
async function repair(b){
  const p = await open(b, 1280, 800);
  const r = await p.evaluate(() => { const s = window.__soul, sim = window.__sim, $ = q => document.querySelector(q); s.DGROUPS.forEach(g => $(`[data-dall=${g.id}]`).click()); s.S.auto = false; s.settle(); sim.run(3, 50);
    const own = e => e.y!==-9, stays = s.dmgObjs.growth.els.find(e => !own(e));      // stays: form 19 says that after the repair a light remains in the body
    const lit = () => s.DMG.map(d => s.dmgObjs[d.id].els.filter(own).reduce((m, e) => Math.max(m, e.u.value), 0)), sum = a => a.reduce((x, y) => x + y, 0), first = sum(lit()); $('[data-dmode=restore]').click();
    const run = s.DM.run && s.S.dmode==='restore', prog = [], light = []; for(let k = 0; k < 250 && s.DM.run; k++){ sim.step(50); prog.push(s.DM.prog); light.push(sum(lit())); }      // a frame counts for 50 ms at most
    const up = prog.every((x, i) => !i || x >= prog[i-1]), down = light.every((x, i) => !i || x <= light[i-1] + 1e-3), high = s.dmgI('crownBelief', 1.1), half = light[Math.floor(light.length/2)];
    const o = {run, up, down, secs:prog.length/20, first:+first.toFixed(1), half:+half.toFixed(1), last:light[light.length-1], mode:s.S.dmode, btn:$('[data-dmode=after]').getAttribute('aria-pressed'), high, still:s.DMG.every(d => s.S.dmg[d.id])};
    sim.run(2, 50); o.gone = Object.values(s.dmgObjs).every(x => !x.g.visible || x.els.every(e => !own(e) || !e.o.visible)); o.light = stays.o.visible && stays.u.value; $('[data-dmode=before]').click(); s.settle(); sim.run(2, 50); o.back = sum(lit()); return o; });
  check(r.run && r.up && r.down && r.secs > 4 && r.secs < 9 && r.half < r.first*.8 && r.half > 0 && r.last < 1e-3 && r.mode==='after' && r.btn==='true' && r.gone && r.light > .5, 'the process of repair: the wave takes a few seconds, the forms fade one after the other, and at its end nothing is left but the light of form 19', JSON.stringify(r));
  check(r.still && r.back > r.first*.98, 'back to "before treatment": the same forms are there again', `${r.first} -> ${r.back.toFixed(1)}`);
  // from where nothing of it could be seen the camera comes to the forms, and from near it stays where it is
  const v = await p.evaluate(() => { const s = window.__soul, sim = window.__sim, $ = q => document.querySelector(q), o = {}; $('#dOff').click(); $('[data-dmg=dirt]').click(); const own = s.O.td; s.select(null, false);
    const near = () => { s.settle(); sim.run(4, 50); return +(s.O.td/own).toFixed(2); }; s.view('all'); $('[data-dmode=restore]').click(); let w = 0; while(s.DM.run && s.DM.wy > 2.7 && w++ < 100) sim.step(50); o.waits = w/20; o.far = near(); $('[data-dmode=before]').click();
    $('#tExplode').click(); sim.run(3, 50); $('[data-dmode=restore]').click(); o.exploded = near(); o.shut = !s.S.explode; $('[data-dmode=before]').click(); s.O.td = own*1.6; s.O.tth = 1.1; $('[data-dmode=restore]').click(); o.stays = [+(s.O.td/own).toFixed(2), s.O.tth]; sim.run(20, 50);
    // the last form goes off in the middle of the wave: nothing is left to repair
    const mid = s.DM.run && s.DM.prog > 0; $('[data-dmg=dirt]').click(); sim.run(3, 50); o.none = mid && !s.DM.run && s.S.dmode==='before' && $('[data-dmode=before]').getAttribute('aria-pressed')==='true'; $('[data-dmg=belief]').click(); o.fresh = s.DM.prog===0 && !s.DM.run; return o; });
  check(v.far < 1.3 && v.waits > .7 && v.waits < 2 && v.exploded < 1.3 && v.shut && v.stays.join()==='1.6,1.1', 'the process of repair, asked for from the whole view or the exploded one: the camera comes to the forms, and the wave waits for it; from near it stays where it is', JSON.stringify(v));
  check(v.none && v.fresh, 'the last form is switched off in the middle of the wave: back to "before treatment", and the next form starts from there');
  // a form that was healed already goes without coming back for a moment; one that was half healed only fades
  const f = await p.evaluate(() => { const s = window.__soul, sim = window.__sim, $ = q => document.querySelector(q), out = [], own = e => e.y!==-9, lit = () => Object.values(s.dmgObjs).reduce((m, x) => x.g.visible ? x.els.filter(own).reduce((m, e) => Math.max(m, e.o.visible ? e.u.value : 0), m) : m, 0);
    const start = () => { $('#dOff').click(); sim.run(60, 50); for(const id of ['dirt','tears','belief']) $(`[data-dmg=${id}]`).click(); s.select(null, false); s.settle(); sim.run(3, 50); }, peak = () => { let m = 0; for(let k = 0; k < 40; k++){ sim.step(1000/60); m = Math.max(m, lit()); } return +m.toFixed(3); };
    start(); const seen = lit(); $('[data-dmode=after]').click(); s.settle(); sim.run(3, 50); const healed = lit(); $('#dOff').click(); out.push(['all of them', peak(), .02]);
    start(); for(const id of ['tears','belief']) $(`[data-dmg=${id}]`).click(); sim.run(60, 50); $('[data-dmode=after]').click(); s.settle(); sim.run(3, 50); $('[data-dmg=dirt]').click(); out.push(['the last one', peak(), .02]);
    start(); $('[data-dmode=restore]').click(); for(let k = 0; k < 300 && s.DM.prog < .55; k++) sim.step(1000/60); const half = lit(); $('#dOff').click(); out.push(['in the middle of the wave', peak(), half + .02]); return {seen, healed, out}; });
  check(f.seen > .9 && f.healed < .001 && f.out.every(x => x[1] <= x[2]), 'the forms are switched off after the treatment, or in the middle of it: none of them comes back on its way out', JSON.stringify(f));
  // the same, part by part: what the wave has cleaned stays clean, and the line between clean and not clean does not move back, as long as something of the forms is seen
  const h = await p.evaluate(() => { const s = window.__soul, sim = window.__sim, $ = q => document.querySelector(q), out = {}, own = e => e.y!==-9, parts = () => Object.values(s.dmgObjs).flatMap(x => x.els.filter(own).map(e => x.g.visible && e.o.visible ? e.u.value : 0));
    const leave = (name, act) => { const a = parts(), wy = s.DM.wy; let m = 0, line = 0; act(); for(let k = 0; k < 60; k++){ sim.step(1000/60); const b = parts(); b.forEach((v, i) => m = Math.max(m, v - (a[i] || 0))); if(b.some(v => v > .02)) line = Math.max(line, s.DM.wy - wy); } out[name] = [+m.toFixed(3), +line.toFixed(2)]; };
    const start = () => { if(s.S.explode) $('#tExplode').click(); $('#dOff').click(); sim.run(60, 50); };
    for(const part of [.3, .47, .7]){ start(); for(const id of ['dirt','tears','belief']) $(`[data-dmg=${id}]`).click(); s.select(null, false); s.settle(); sim.run(3, 50); $('[data-dmode=restore]').click(); for(let k = 0; k < 400 && s.DM.prog < part; k++) sim.step(1000/60); leave('all off at ' + part, () => $('#dOff').click()); }
    // a form of the user's own, and the tour of the forms up to "after the treatment": from there to the exploded view or to the quiz, where no form is shown. Afterwards the form is there again
    for(const [name, act, back] of [['exploded view', () => $('#tExplode').click(), () => $('#tExplode').click()], ['quiz', () => $('#tQuiz').click(), () => $('.qx').click()]]){
      start(); $('[data-dmg=dirt]').click(); $('#dTour').click(); for(let k = 0; k < 40 && s.DTOUR[s.tour.tourI].k!==4; k++){ $('#info [data-nav="1"]').click(); sim.run(2, 50); } const at = s.S.dmode; s.settle(); sim.run(3, 50); leave(name + ' ' + at, act); back(); s.settle(); sim.run(60, 50); out[name + ', and back'] = [s.S.dmg.dirt && s.S.dmode==='before' && Math.max(...parts()) > .9 ? 0 : 1, 0]; }
    return out; });
  check(Object.keys(h).length===7 && Object.values(h).every(([m, line]) => m <= .02 && line <= .01), 'the treatment is left at any moment, for nothing, for the exploded view or for the quiz: no part that is clean comes back', JSON.stringify(h));
  await p.context().close();

  // the card's own buttons; and the picture after the treatment is the healthy one
  const q = await open(b, 640, 420, {draw:true});
  const c = await q.evaluate(() => { const s = window.__soul, sim = window.__sim, $ = x => document.querySelector(x), set = L => { for(const k in s.S.dmg) s.S.dmg[k] = L.includes(k); }, cam = v => Object.assign(s.O, {td:v[0], tty:v[1], tth:.35, tph:1.42}); s.S.auto = false; s.S.creator = false; const out = [];
    for(const [L, v] of [[['dirt','tears','belief','loss','wholeLoss','cursesAll'], [4.6, 0]], [['vDistorted','vTorn','lineage','collapse','disconnect','vMissing'], [5.4, .4]], [['crownTears','crownContam','curses','crownTools','implants','vBlocked'], [1.7, 1.05]]]){
      set([]); s.S.dmode = 'before'; s.DM.prog = 0; s.DM.run = false; s.sync(); cam(v); const h = sim.shot(); set(L); s.sync(); const a = sim.shot(); s.setDmode('after'); cam(v); const z = sim.shot(); out.push([sim.diff(h, a), sim.diff(h, z, 3)]); }
    set([]); s.setDmode('before'); $('[data-dmg=holes]').click(); $('#info [data-dgo=restore]').click(); const go = s.DM.run && s.S.dmode==='restore'; s.setDmode('after'); sim.jump(); sim.step(0); const bt = !!$('#info [data-dgo=before]'); $('#info [data-dgo=before]').click(); const back = s.S.dmode==='before'; $('#info [data-doff=holes]').click();
    return {out, go, bt, back, off:!s.S.dmg.holes && !s.S.sel}; });
  check(c.out.every(x => x[0] > 800 && x[1]===0), '"after treatment" is exactly the healthy model, while the forms stay chosen', c.out.map(x => `${x[0]} pixels of damage, ${x[1]} left after it`).join('; '));
  // the wave in the middle of the body (its own light is switched off here): above it the picture is already that of the healthy model, below it still that of the form. [form, camera, above, below (heights), only outside this distance from the middle, how much a pixel has to change to count: the column of the vortex is so bright that the figure's transparency, which is still on, moves it by 5-10 levels of 255]
  const w = await q.evaluate(() => { const s = window.__soul, sim = window.__sim, V = new THREE.Vector3(), cv = s.R.domElement, set = id => { for(const k in s.S.dmg) s.S.dmg[k] = k===id; s.S.dmode = 'before'; s.DM.run = false; s.DM.prog = 0; s.select(null, false); s.S.auto = false; s.sync(); };
    return [['belief', [2.6, 0], [.45, .95], [-.9, -.4]], ['contamination', [3, 0], [.5, 1.1], [-1, -.5]], ['growthFreeze', [2.6, 0], [.62, .95], [-.9, -.4]], ['dirt', [3.8, 0], [.5, 1.3], [-1.3, -.5], .62], ['vDistorted', [5, .3], [1.35, 2.1], [-1.7, -1.05], 0, 30]].map(([id, v, up, low, side, th = 12]) => {
      const cam = () => Object.assign(s.O, {td:v[0], tty:v[1], tth:0, ph:1.5, tph:1.5}); set(''); cam(); const h = sim.shot(); set(id); cam(); const a = sim.shot(); s.DM.prog = .47; const m = sim.shot(); s.DM.prog = 0;
      const W = cv.width, H = cv.height, row = y => Math.round((1 - V.set(0, y, 0).project(s.cam).y)/2*H), dx = side ? Math.abs(V.set(side, 0, 0).project(s.cam).x)*W/2 : -1;
      const part = (p, q, [y0, y1]) => { let n = 0, all = 0; for(let j = Math.max(0, row(y1)); j < Math.min(H, row(y0)); j++) for(let i = 0; i < W; i++){ if(Math.abs(i - W/2) <= dx) continue; all++; const k = (j*W + i)*4; if(Math.abs(p[k]-q[k]) + Math.abs(p[k+1]-q[k+1]) + Math.abs(p[k+2]-q[k+2]) + Math.abs(p[k+3]-q[k+3]) > th) n++; } return +(100*n/all).toFixed(2); };
      return {id, was:[part(h, a, up), part(h, a, low)], clean:part(h, m, up), still:part(a, m, low)}; }); });
  check(w.every(x => x.was[0] > .8 && x.was[1] > .8 && x.clean < .08*x.was[0] && x.still < .08*x.was[1]), 'in the middle of the wave: what is above it is whole already, what is below it is still as it was (skin, haze, ice, the wall of the first field, the vortex)', w.map(x => `${x.id}: above ${x.was[0]}% -> ${x.clean}%, below ${x.was[1]}% (${x.still}% changed)`).join('; '));
  check(c.go && c.bt && c.back && c.off, 'the card of a form: "שיקום וניקוי", "חזרה ללפני הטיפול" and "הסתרת הצורה" work', JSON.stringify([c.go, c.bt, c.back, c.off]));
  await q.context().close();

  const n = await open(b, 900, 600, {reduce:true});
  const m = await n.evaluate(() => { const s = window.__soul; document.querySelector('[data-dmg=dirt]').click(); document.querySelector('[data-dmode=restore]').click(); return {m:s.S.dmode, run:s.DM.run, prog:s.DM.prog}; });
  check(m.m==='after' && !m.run && m.prog===1, 'reduced motion: the repair goes straight to its end, without a moving wave', JSON.stringify(m));
  await n.context().close();
}

// 6. the guided tour of the forms
async function tour(b){
  const one = async ([name, w, h, touch]) => { const p = await open(b, w, h, {touch});
    const r = await p.evaluate(() => { const s = window.__soul, sim = window.__sim, $ = q => document.querySelector(q), on = () => s.DMG.filter(d => s.S.dmg[d.id]).map(d => d.id).join(), els = () => s.ELEM.filter(x => s.S.el[x.id]).map(x => x.id).join(), out = [], N = s.DTOUR.length - 1; let whole = false;
      s.S.dmg.karma = true; s.sync(); $('#tExplode').click(); sim.run(10, 50); $('#dTour').click(); sim.run(4, 50);      // a form of the user's own is on, and the view is exploded
      const start = !s.S.explode && s.tour.tourI===0 && $('#dTour').getAttribute('aria-pressed')==='true' && $('#vTour').getAttribute('aria-pressed')==='false';
      for(let i = 0; i < N; i++){ const st = s.DTOUR[i], k = st.k==null ? null : s.DSTEP[st.k], x = s.ELEM.find(x => x.id===st.e), info = $('#info'); sim.run(3, 50);      // the last steps show the elements of creation, which heal
        const want = s.DMG.filter(d => (k ? k.show : [st.d]).includes(d.id)).map(d => d.id).join(), title = k ? k.t : (x || s.DMG.find(d => d.id===st.d)).name;
        const mode = k && k.mode || 'before'; if(st.k===4) whole = info.textContent.includes('השדות שלמים'); if(!(s.tour.tourI===i && on()===want && els()===(st.e || '') && s.S.dmode===mode && !info.hidden && info.querySelector('h2').textContent===title && info.querySelector('.cnt').textContent.includes(`${i+1} מתוך ${N}`))) out.push([i, title, on(), s.S.dmode, info.hidden || info.querySelector('.cnt').textContent].join('/'));
        if(i < N - 1) info.querySelector('[data-nav="1"]').click(); }
      const last = whole && s.DTOUR.slice(-6, -1).every(x => x && x.e); $('#info [data-nav="1"]').click(); sim.run(3, 50);
      const end = s.tour.tourI===-1 && on()==='karma' && !els() && s.S.dmode==='before' && !s.S.sel && $('#dTour').getAttribute('aria-pressed')==='false' && $('#toast').textContent.includes('סוף הסיור');
      $('#dTour').click(); sim.run(3, 50); const again = on(); $('#dTour').click(); sim.run(3, 50); const stop = s.tour.tourI===-1 && on()==='karma' && !s.S.sel;      // stopped by its own button
      $('#dTour').click(); sim.run(3, 50); $('[data-dmg=holes]').click(); sim.run(3, 50); const own = s.tour.tourI===-1 && on()==='karma,holes' && s.S.sel.d==='holes';      // a form chosen by hand
      $('#dTour').click(); sim.run(3, 50); $('#vTour').click(); sim.run(3, 50); const other = s.tour.tourI===0 && s.tourList()===s.TOUR && on()==='karma,holes'; $('#vTour').click(); s.endIntro && s.endIntro();
      return {N, start, out, last, end, again, stop, own, other}; });
    // it goes on by itself, and the wave runs in its step
    const a = await p.evaluate(() => { const s = window.__soul, sim = window.__sim, $ = q => document.querySelector(q); $('#dOff').click(); $('#dTour').click(); let t = 0; while(s.tour.tourI===0 && t < 800){ sim.step(50); t++; } const first = t/20;      // a frame counts for 50 ms at most
      while(!(s.DTOUR[s.tour.tourI].k===3)) { s.tourStep(1); sim.step(50); } const i = s.tour.tourI; let wave = false; t = 0; while(s.tour.tourI===i && t < 800){ sim.step(50); wave = wave || s.DM.run; t++; } const w = t/20, after = s.S.dmode;
      $('#info [data-tp]').click(); const n = s.tour.tourI; for(let k = 0; k < 800; k++) sim.step(50); const held = s.tour.tourI===n; $('#dTour').click(); return {first, w, wave, after, held}; });
    await p.context().close(); return {name, r, a}; };
  const rs = await Promise.all([['desktop',1280,800,0], ['phone',390,844,1]].map(one));
  for(const {name, r, a} of rs){
    check(r.start && !r.out.length && r.last && r.end, `tour of the forms, ${name}: ${r.N} steps, each with its forms and its card, and what was shown before comes back at the end`, r.out.slice(0, 3).join(' | ') || JSON.stringify([r.start, r.last, r.end]));
    check(r.again==='dirt,belief,tears' && r.stop && r.own && r.other, `tour of the forms, ${name}: stopping it, choosing a form by hand, and the other tour`, JSON.stringify([r.again, r.stop, r.own, r.other]));
    check(a.first >= 8 && a.first <= 21 && a.wave && a.w >= 8 && a.after==='after' && a.held, `tour of the forms, ${name}: it goes on by itself, waits for the wave, and can be paused`, JSON.stringify(a));
  }
}

// 6b. however the tour of the forms is left, its forms go with it, and the form that was shown before it (karma) comes back
async function leave(b){
  const one = async ([name, w, h, touch]) => { const p = await open(b, w, h, {touch});
    const r = await p.evaluate(touch => { const s = window.__soul, sim = window.__sim, $ = q => document.querySelector(q), on = () => s.DMG.filter(d => s.S.dmg[d.id]).map(d => d.id).join(), bad = [], go = q => { $(q).click(); sim.run(3, 50); };
      const wheel = () => { $('#cv').dispatchEvent(new WheelEvent('wheel', {deltaY:60, bubbles:true, cancelable:true})); sim.run(3, 50); }, x = () => go('#info .x');
      const start = (own = 'karma') => { if(!$('#quiz').hidden) go('.qx'); go('#dOff'); go(`[data-dmg=${own}]`); s.select(null); go('#dTour'); if(on()!=='dirt,belief,tears') bad.push('the tour did not start: ' + on()); };
      const is = (what, want = 'karma', more = true) => { if(on()!==want || !more || s.S.dmode!=='before') bad.push(`${what}: ${on() || 'none'}${more ? '' : ' (state)'} ${s.S.dmode}`); };
      start(); go('#tExplode'); go('#tExplode'); is('exploded view and back');
      start(); wheel(); if(on()!=='dirt,belief,tears') bad.push('stopped by the wheel, the step is still chosen: ' + on()); go('#tExplode'); go('#tExplode'); is('wheel, exploded view and back');
      start(); go('#bAll'); is('everything together');
      start(); wheel(); go('#bAll'); is('wheel, everything together');
      start(); while(!(s.DTOUR[s.tour.tourI].k===3)) s.tourStep(1); sim.run(3, 50); go('#bAll'); is('everything together, at the step of the repair', 'karma', !s.DM.run && s.DM.prog===0);
      start(); wheel(); go('#vTour'); is('wheel, the other tour, while it runs', 'karma', s.tour.tourI===0 && s.tourList()===s.TOUR); go('#vTour'); s.INTRO.on = false; sim.run(3, 50); is('and after it');
      if(!touch) for(const m of ['restore','after']){ start(); go('#info [data-nav="1"]'); go('#info [data-nav="1"]'); x(); go(`[data-dmode=${m}]`); if(!(on()==='belief' && s.S.dmode===m && !$('#info').hidden && s.tour.tourI===-1)) bad.push(`${m} in a step whose card was closed: ${on() || 'none'} ${s.S.dmode}`); s.select(null); sim.run(3, 50); is(`${m} in a step whose card was closed, and the card closed again`); }
      start(); x(); wheel(); if(touch){ s.select(null); sim.run(3, 50); } is('the X of the card, then the wheel');
      start(); wheel(); s.select({t:'ruach'}); sim.run(3, 50); is('wheel, a layer'); s.select(null);
      start(); go('#tQuiz'); const q0 = !!$('#qzQ'); go('.qx'); is('the quiz', 'karma', q0);
      go('#tQuiz'); go('#dTour'); if(!(on()==='dirt,belief,tears' && $('#quiz').hidden && !$('#info').hidden)) bad.push('the tour, started in the quiz: ' + on() + ', card ' + !$('#info').hidden); go('#dTour'); is('and stopped');
      go('#dOff'); go('#tQuiz'); go('[data-dmg=karma]'); is('a form chosen in the quiz', 'karma', $('#quiz').hidden && !$('#info').hidden && s.S.sel.d==='karma');
      start('dirt'); go('#info [data-nav="1"]'); wheel(); go('#info [data-doff]'); is('"hide" on a form that was on before the tour too', '');
      start(); x(); go('[data-dmg=dirt]'); is('the X of the card, then a pressed button of the step');
      // the button that turns the forms off, in the tour and after it was stopped: a tool of the elements that was on stays, and the tour's own goes
      const els = () => s.ELEM.filter(d => s.S.el[d.id]).map(d => d.id).join(); go('#eOff'); go('[data-elem=pWater]'); for(const m of ['in the tour', 'after the wheel stopped it']){ start(); while(!s.DTOUR[s.tour.tourI].e) s.tourStep(1); sim.run(3, 50); const e0 = els(); if(m!=='in the tour') wheel(); go('#dOff'); if(e0==='pWater' || !e0 || on() || els()!=='pWater' || s.tour.tourI!==-1) bad.push(`"off" ${m}: ${e0} -> ${els() || 'none'}/${on() || 'none'}`); } go('#eOff');
      start(); wheel(); go('[data-dmg=dirt]'); is('wheel, then a pressed button of the step', 'karma', !s.S.sel);
      start(); go('#info [data-nav="1"]'); const v = window.__saved; if(Object.keys(v.dmg).filter(k => v.dmg[k]).join()!=='karma' || v.dmode!=='before' || v.sel) bad.push('the state saved in the middle: ' + JSON.stringify([v.dmg, v.dmode, v.sel]).slice(0, 80)); go('#dTour');
      start(); go('#tSearch'); const i = $('#srchIn'); i.value = 'טפילים'; i.dispatchEvent(new Event('input', {bubbles:true})); i.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', bubbles:true})); sim.run(3, 50); is('a form found by the search', 'parasites,karma', s.S.sel && s.S.sel.d==='parasites'); s.select(null); sim.run(3, 50); is('and its card closed', 'parasites,karma');
      return bad; }, touch);
    await p.context().close(); return {name, r}; };
  for(const {name, r} of await Promise.all([['desktop',1280,800,0], ['phone',390,844,1]].map(one))) check(!r.length, `every way out of the tour of the forms, ${name}: its forms go, and what was shown before it comes back`, r.slice(0, 5).join(' | '));

  // by keyboard: the button of the card that was pressed keeps the focus, also when it turns into another one
  const k = await open(b, 1280, 800); await k.evaluate(() => { document.querySelector('[data-dfold=all]').click(); document.querySelector('[data-dfold=body]').click(); document.querySelector('[data-dmg=dirt]').focus(); });
  await k.keyboard.press('Enter'); const f = []; for(const q of ['[data-dgo]', '[data-dgo]', '[data-iso]']){ await k.focus('#info ' + q); await k.keyboard.press('Enter'); await k.evaluate(() => window.__sim.run(3, 50)); f.push(await k.evaluate(q => document.activeElement.matches('#info ' + q), q)); }
  check(f.every(Boolean), 'by keyboard, the button of the card that was pressed keeps the focus: repair, back to before it, isolation', JSON.stringify(f));
  // reduced motion switched on in the middle of the wave
  await k.evaluate(() => { document.querySelector('[data-dmode=restore]').click(); window.__sim.run(20, 50); }); const m0 = await k.evaluate(() => window.__soul.DM.run); await k.emulateMedia({reducedMotion:'reduce'}); await k.waitForTimeout(150);
  const m = await k.evaluate(() => { const s = window.__soul; window.__sim.run(2, 50); return {run:s.DM.run, prog:s.DM.prog, mode:s.S.dmode}; }); check(m0 && !m.run && m.prog===1 && m.mode==='after', 'reduced motion switched on during the repair: straight to its end', JSON.stringify(m));
  await k.context().close();
}

// 7. the rest of the page
async function rest(b){
  const p = await open(b, 1280, 800);
  const r = await p.evaluate(() => { const s = window.__soul, sim = window.__sim, $ = q => document.querySelector(q), on = () => s.DMG.filter(d => s.S.dmg[d.id]).map(d => d.id).join(), o = {}, seen = () => Object.values(s.dmgObjs).filter(x => x.g.visible).length;
    $('[data-dmg=curses]').click(); sim.run(2, 50); $('#info [data-nav="1"]').click(); sim.run(2, 50); o.next = on()==='dirt,curses' && s.S.sel.d==='dirt'; $('#info [data-nav="1"]').click(); sim.run(2, 50); o.next2 = on()==='belief,curses' && s.S.sel.d==='belief'; $('#info [data-nav="-1"]').click(); o.prev = on()==='dirt,curses';
    s.settle(); sim.run(2, 50); $('#info [data-iso]').click(); s.settle(); sim.run(3, 50); o.iso = s.S.iso && s.dmgObjs.dirt.g.visible && !s.dmgObjs.curses.g.visible; $('#info [data-iso]').click(); s.settle(); sim.run(3, 50); o.isoOff = s.dmgObjs.curses.g.visible;
    o.desc = $('#cvDesc').textContent; $('#tExplode').click(); s.settle(); sim.run(6, 50); o.explode = s.S.explode && !seen(); $('#tExplode').click(); s.settle(); sim.run(6, 50); o.together = seen()===2;
    o.saved = window.__saved; $('#dOff').click(); return o; });
  check(r.next && r.next2 && r.prev, 'previous / next goes through the forms, and takes away only what it switched on itself', JSON.stringify([r.next, r.next2, r.prev]));
  check(r.iso && r.isoOff && r.explode && r.together, 'isolation leaves only the chosen form; in the exploded view the forms wait, and come back after it', JSON.stringify([r.iso, r.isoOff, r.explode, r.together]));
  check(r.desc.includes('צורות פגיעה, לפני טיפול: לכלוך מצטבר, גודש ועיוות, קללות וכישופים בכתר.'), 'screen readers: the forms that show are told, with the state of the treatment');
  const f = await p.evaluate(async () => { const s = window.__soul, $ = q => document.querySelector(q), btn = [...document.querySelectorAll('button')].find(x => /חיפוש/.test(x.getAttribute('aria-label') || x.textContent)); btn.click(); const i = $('#srchIn'); i.value = 'טפילים'; i.dispatchEvent(new Event('input', {bubbles:true})); const n = [...document.querySelectorAll('#srchList button,#srchList [role=option],#srch li')].map(x => x.textContent.trim());
    i.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', bubbles:true})); return {n:n.slice(0, 3), sel:s.S.sel, on:s.DMG.filter(d => s.S.dmg[d.id]).map(d => d.id).join()}; });
  check(f.sel && f.sel.d && f.on===f.sel.d, 'search finds a form and shows it', JSON.stringify(f));
  const z = await p.evaluate(() => { const s = window.__soul, sim = window.__sim, $ = q => document.querySelector(q); const seen = () => Object.values(s.dmgObjs).filter(x => x.g.visible).length; s.settle(); sim.run(3, 50); const a = seen(); $('#tQuiz').click(); s.settle(); sim.run(4, 50); const quiz = !!$('#qzQ'), c = seen(); $('.qx').click(); s.settle(); sim.run(4, 50); return {a, quiz, c, end:seen()}; });
  check(z.a===1 && z.quiz && z.c===0 && z.end===1, 'in the quiz ("מצא את הרובד") no form of damage hides the layers, and after it the form is back', JSON.stringify(z));
  await p.context().close();

  // a saved state: the same forms come back; a repair that was cut in the middle comes back at its end
  const st = Object.assign({}, r.saved, {dmg:{loss:true, karma:true, nonsense:true}, dmode:'restore', dopen:{all:true, body:true}, sel:null});
  const q = await open(b, 1280, 800, {data:st});
  const v = await q.evaluate(() => { const s = window.__soul; return {on:s.DMG.filter(d => s.S.dmg[d.id]).map(d => d.id).join(), keys:Object.keys(s.S.dmg).length, m:s.S.dmode, prog:s.DM.prog, open:!document.getElementById('dBox').hidden && !document.getElementById('dg-body').hidden && document.getElementById('dg-crown').hidden}; });
  check(v.on==='loss,karma' && v.keys===36 && v.m==='after' && v.prog===1 && v.open, 'a saved state comes back: the forms, the state of the treatment and the open folders', JSON.stringify(v));
  await q.context().close();

  // the sentence about medicines, which must stay
  const k = await open(b, 900, 600); const t = await k.evaluate(() => { document.querySelector('[data-dmg=toxins]').click(); return document.getElementById('info').textContent; });
  check(t.includes('זו תפיסה אנרגטית ולא המלצה רפואית: אין להפסיק או לשנות תרופה בלי הרופא.'), 'form 14 keeps the sentence about medicines');
  await k.context().close();
}

// 8. a browser without WebGL2, such as the iPhone's until iOS 15: another version of every shader is compiled there
async function older(b){
  const p = await open(b, 420, 520, {draw:true, old:true}), before = errs.length;
  const r = await p.evaluate(() => { const s = window.__soul, w = window.__sim, gl = s.R.getContext(); const draw = s.R.render, idle = n => { s.R.render = () => {}; w.run(n, 0); s.R.render = draw; }; idle(2); const a = w.shot(); s.DMG.forEach(d => s.S.dmg[d.id] = true); s.sync(); idle(s.DMG.length + 6); const c = w.shot();
    return {one:!(window.WebGL2RenderingContext && gl instanceof WebGL2RenderingContext), built:s.DMG.filter(d => s.dmgObjs[d.id]).length, seen:w.diff(a, c)/(a.length/4), programs:s.R.info.programs.length}; });
  check(r.one && r.built===36 && r.seen > .1 && errs.length===before, 'an older browser with only WebGL1: all 36 forms are drawn, with no error in the shaders', `${r.programs} programs, ${(r.seen*100).toFixed(0)}% of the picture changed`);
  await p.context().close();
}

run({folder, groups, tour, leave, rest, names, repair, older, forms});      // ONLY=names,tour runs only these
