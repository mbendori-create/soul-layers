// Checks the elements of creation ("טיהור כולל ביסודות הבריאה"), on a desktop and on a phone, in one run:
//   1. the folder stands under the forms of damage, closed; six tools, all of them off
//   2. each tool goes on and off by its button, is seen in the picture, opens its card, and leaves nothing behind
//   3. the names of its parts stand beside it: whole and apart, also with all six together
//   4. all together, and the button that turns everything off
//   5. the tour of the elements: every step, stopping it, every way out of it; what was shown before it comes back
//   6. previous / next, search, isolation, the exploded view, the quiz, a saved state, the description for screen readers, the keyboard
//   7. together with the forms of damage: before the treatment, the repair from the card of the element, and after it
//   8. with reduced motion every tool is a still picture
//   9. the movement is calm: no part of the picture, however small, flashes more than three times a second
//  10. an older browser, which has only WebGL1
// The clock is simulated (tests/sim.js). Prints PASS/FAIL lines. Exit code 1 if anything failed.
//   node tests/ui/elements.js [html file]
const { check, errs, launch, open, run } = require('../sim.js');
const IDS = ['pLife','pAir','pFire','pWater','pEarth','pDrain'];

// 1. the folder
async function folder(b){
  const p = await open(b, 1280, 800);
  const r = await p.evaluate(() => { const s = window.__soul, $ = q => document.querySelector(q), box = $('#eBox');
    const o = {under:!!($('#secDmg').compareDocumentPosition($('#secElem')) & Node.DOCUMENT_POSITION_FOLLOWING), title:$('#eName').textContent, closed:box.hidden && $('[data-dfold=elem]').getAttribute('aria-expanded')==='false', on:s.ELEM.filter(x => s.S.el[x.id]).length, objs:Object.keys(s.elObjs).length, count:$('#eCount').textContent};
    $('[data-dfold=elem]').click(); o.open = !box.hidden; o.subs = [...document.querySelectorAll('[data-elem]')].map(x => x.querySelector('small').textContent); o.right = s.ELEM.every((x, i) => document.querySelectorAll('[data-elem]')[i].querySelector('span').firstChild.textContent===x.name && x.txt.length > 60 && x.parts.length===3 && x.lab.length===3 && s.EVIEW[x.id]);
    o.all = $('#eAll').textContent; o.under = o.under && $('#eTour').textContent.includes('סיור ביסודות הבריאה'); return o; });
  check(r.under && r.title==='טיהור כולל ביסודות הבריאה' && r.closed && !r.on && !r.objs && r.count==='6 כלים · כבויים', 'the folder stands under the forms of damage, closed, and every tool is off', `${r.title}: ${r.count}`);
  check(r.open && r.right && r.subs.join('|')==='יסוד החיים|יסוד האוויר|יסוד האש|יסוד המים|יסוד האדמה|תמצית אור החיים של הבורא' && r.all.includes('(6)'), 'life, air, fire, water, earth, and the essence that cleans, drains and charges', r.subs.join(', '));
  await p.context().close();
}

// 2. each tool by its button, with pictures. Each share has a browser of its own: the pages of one browser wait for each other when they draw
async function each(list, w, h, touch){
  const b = await launch(), p = await open(b, w, h, {draw:true, touch}), bad = [], px = [];
  await p.evaluate(() => { const s = window.__soul; window.__still = () => { s.view('all'); s.S.auto = false; s.O.tth = .55; s.setT(0); return window.__sim.shot(); }; window.__still(); window.__h0 = window.__still(); });
  for(const id of list){
    const r = await p.evaluate(id => { const s = window.__soul, sim = window.__sim, btn = document.querySelector(`[data-elem="${id}"]`), x = s.ELEM.find(x => x.id===id), info = document.getElementById('info'), o = {};
      btn.click(); s.S.auto = false; s.setT(3); const a = sim.shot(), g = s.elObjs[id] && s.elObjs[id].g; o.on = s.S.el[id] && btn.getAttribute('aria-pressed')==='true' && s.S.sel.e===id && !!g && g.visible;
      o.card = !info.hidden && info.querySelector('h2').textContent===x.name && info.textContent.includes(x.sub) && info.textContent.includes(x.txt) && x.parts.every(t => info.textContent.includes(t)) && info.querySelector('.cnt').textContent.includes(`${s.ELEM.indexOf(x) + 1} מתוך 6`) && document.getElementById('eCount').textContent.includes(x.name);
      s.S.el[id] = false; const z = sim.shot(); o.px = +(100*sim.diff(a, z)/(a.length/4)).toFixed(2); s.S.el[id] = true;                // the same view without the tool
      btn.click(); s.S.auto = false; sim.shot(); o.off = !s.S.el[id] && btn.getAttribute('aria-pressed')==='false' && !s.S.sel && !g.visible; return o; }, id);
    if(!(r.on && r.card && r.off && r.px > 1)) bad.push(id + ' ' + JSON.stringify(r)); px.push(`${id} ${r.px}%`);
  }
  const clean = await p.evaluate(() => window.__sim.diff(window.__h0, window.__still(), 3));
  await b.close(); return {bad, px, clean};
}
async function tools(){
  const h = [IDS.slice(0, 3), IDS.slice(3)], r = await Promise.all([[h[0], 720, 480, 0], [h[1], 720, 480, 0], [h[0], 360, 640, 1], [h[1], 360, 640, 1]].map(a => each(...a)));
  for(const [name, rs] of [['desktop', r.slice(0, 2)], ['phone', r.slice(2)]]){
    const bad = rs.flatMap(x => x.bad); check(!bad.length, `${name}: each of the six tools goes on, is seen, has its card, and goes off`, bad.join(' | ') || rs.flatMap(x => x.px).join(', '));
    check(rs.every(x => x.clean===0), `${name}: after all of them the model is exactly as it was`, rs.map(x => x.clean + ' pixels differ').join(', '));
  }
}

// 3. the names of the parts
async function names(b){
  const one = async ([name, w, h, touch, lab]) => { const p = await open(b, w, h, {touch}), bad = [];
    if(lab) await p.evaluate(v => { const i = document.getElementById('sLab'); i.value = v; i.dispatchEvent(new Event('input', {bubbles:true})); }, lab);
    for(const id of [...IDS, 'all']){ const r = await p.evaluate(id => { const s = window.__soul, sim = window.__sim, x = s.ELEM.find(x => x.id===id); s.select(null, false); for(const y of s.ELEM) s.S.el[y.id] = id==='all' || y.id===id; s.select({e:id}, true); s.S.auto = false; s.settle(); sim.run(24, 50);
        const r = sim.names(x ? x.lab : s.ELEM.map(y => y.id==='pDrain' ? y.name : y.sub)); for(let k = 0; k < 6 && !r.out.length; k++){ sim.run(20, 50); r.out.push(...sim.names(x ? x.lab : s.ELEM.map(y => y.id==='pDrain' ? y.name : y.sub)).out); } return r; }, id);
      if(r.n < r.of || r.out.length) bad.push(id + ': ' + (r.out.slice(0, 3).join('; ') || `${r.n} of ${r.of} names`)); }
    await p.context().close(); return {name, bad}; };
  const rs = await Promise.all([['desktop',1440,900,0], ['desktop, names at 1.5',1280,720,0,1.5], ['phone',390,844,1], ['phone on its side',844,390,1], ['a low desktop',1100,640,0], ['a narrow window',1024,768,0]].map(one));
  for(const r of rs) check(!r.bad.length, `names, ${r.name}: three beside every tool and six for all of them, whole and apart, also while it moves`, r.bad.slice(0, 6).join(' | '));
}

// 4. all together
async function together(b){
  const p = await open(b, 1280, 800);
  const r = await p.evaluate(() => { const s = window.__soul, sim = window.__sim, $ = q => document.querySelector(q), on = () => s.ELEM.filter(x => s.S.el[x.id]).length, seen = () => Object.values(s.elObjs).filter(o => o.g.visible).length, o = {}, go = q => { $(q).click(); s.settle(); sim.run(3, 50); };
    go('#eAll'); o.all = [on(), seen(), $('#eAll').getAttribute('aria-pressed'), $('#eCount').textContent, s.S.sel.e, $('#info h2').textContent, $('#info').textContent.includes('יסוד האדמה'), !!$('#info [data-nav]')]; go('#eAll'); o.none = [on(), seen(), s.S.sel];
    go('#eAll'); go('[data-elem=pFire]'); o.five = [on(), $('#eCount').textContent, $('#eAll').getAttribute('aria-pressed')]; go('#eOff'); o.off = [on(), seen(), s.S.sel]; return o; });
  check(r.all.join('|')==='6|6|true|6 מתוך 6 פועלים עכשיו|all|כל כלי הטיהור ביחד|true|false', 'all six together: seen, counted, and with one card', JSON.stringify(r.all));
  // alone a tool is at its full strength, also when the others are on but hidden by its isolation; together they are quieter, so that the figure is seen through them
  const m = await p.evaluate(() => { const s = window.__soul, sim = window.__sim, $ = q => document.querySelector(q), out = {}, at = (id = 'pFire') => { s.settle(); sim.run(3, 50); return +s.elObjs[id].mul.toFixed(2); };
    for(const g of [false, true]){ s.S.glow = g; s.sync(); $('#eOff').click(); $('[data-elem=pFire]').click(); const one = at(); $('[data-elem=pWater]').click(); const two = at(); $('#eAll').click(); const all = at(); $('[data-elem=pEarth]').click(); $('[data-elem=pEarth]').click(); s.select({e:'pEarth'}); $('#info [data-iso]').click(); const iso = at('pEarth'); $('#info [data-iso]').click(); out[g ? 'bright' : 'usual'] = [one, two, all, iso]; } s.S.glow = false; s.sync(); $('#eOff').click(); return out; });
  check(Object.values(m).every(([one, two, all, iso]) => one===1 && iso===1 && two < 1 && two > .55 && all < two && all < .45), 'one tool, or an isolated one, is at full strength; together they are quieter, more so in the bright colours', JSON.stringify(m));
  // many that come or go at once: the light of each only rises to its place, or only falls. No flash in between
  const g = await p.evaluate(() => { const s = window.__soul, sim = window.__sim, $ = q => document.querySelector(q), bad = [], ids = s.ELEM.map(x => x.id), light = () => ids.map(id => { const o = s.elObjs[id]; return o.g.visible ? o.els.reduce((m, e) => m + e.u.value, 0) : 0; });
    const go = (what, act, dir) => { let a = light(), n = 0; act(); for(let k = 0; k < 90; k++){ sim.step(1000/60); const b = light(); b.forEach((v, i) => { if((v - a[i])*dir(ids[i]) < -.004) n++; }); a = b; } if(n) bad.push(`${what}: ${n}`); s.settle(); sim.run(3, 50); }, up = () => 1, down = () => -1;
    s.S.flow = false; s.S.auto = false; for(const glow of [false, true]){ s.S.glow = glow; s.sync(); $('#eAll').click(); s.settle(); sim.run(3, 50); $('#eOff').click(); s.settle(); sim.run(3, 50); const t = glow ? ', bright colours' : '';
      go('all on' + t, () => $('#eAll').click(), up); s.select({e:'pEarth'}); go('one isolated' + t, () => $('#info [data-iso]').click(), id => id==='pEarth' ? 1 : -1); go('no longer isolated' + t, () => $('#info [data-iso]').click(), id => id==='pEarth' ? -1 : 1);
      go('exploded' + t, () => $('#tExplode').click(), down); $('#tExplode').click(); s.settle(); sim.run(40, 50); go('all off' + t, () => $('#eOff').click(), down); }
    s.S.flow = true; s.S.glow = false; s.sync(); return bad; });
  check(!g.length, 'all six come, go, or give way to an isolated one: the light of each only rises or only falls, without a flash', g.join('; ') + ' (frames)');
  check(r.none.join()==='0,0,' && r.five.join('|')==='5|5 מתוך 6 פועלים עכשיו|false' && r.off.join()==='0,0,', 'the same button turns them off; one of them can go; and "כיבוי כל כלי הטיהור" turns off the rest', JSON.stringify([r.none, r.five, r.off]));
  await p.context().close();
}

// 5. the tour of the elements
async function tour(b){
  const one = async ([name, w, h, touch]) => { const p = await open(b, w, h, {touch});
    const r = await p.evaluate(() => { const s = window.__soul, sim = window.__sim, $ = q => document.querySelector(q), els = () => s.ELEM.filter(x => s.S.el[x.id]).map(x => x.id).join(), dm = () => s.DMG.filter(d => s.S.dmg[d.id]).map(d => d.id).join(), go = q => { $(q).click(); sim.run(3, 50); }, out = [], N = s.ETOUR.length - 1, bad = [];
      const is = (what, want = 'pWater', more = true) => { if(els()!==want || dm()!=='karma' || !more || s.S.dmode!=='before') bad.push(`${what}: ${els() || 'none'}/${dm() || 'none'}${more ? '' : ' (state)'} ${s.S.dmode}`); };
      go('[data-dmg=karma]'); go('[data-elem=pWater]'); go('#tExplode'); go('#eTour');      // a form and a tool of the user's own are on, and the view is exploded
      const start = !s.S.explode && s.tour.tourI===0 && $('#eTour').getAttribute('aria-pressed')==='true' && $('#dTour').getAttribute('aria-pressed')==='false' && $('#vTour').getAttribute('aria-pressed')==='false';
      for(let i = 0; i < N; i++){ const st = s.ETOUR[i], x = s.ELEM.find(x => x.id===st.e), info = $('#info'); if(!(s.tour.tourI===i && els()===(x ? x.id : s.ELEM.map(x => x.id).join()) && !dm() && !info.hidden && info.querySelector('h2').textContent===(x ? x.name : 'כל כלי הטיהור ביחד') && info.querySelector('.cnt').textContent.includes(`${i+1} מתוך ${N}`))) out.push([i, els(), dm(), info.hidden || info.textContent.slice(0, 40)].join('/')); go('#info [data-nav="1"]'); }
      is('its end', 'pWater', s.tour.tourI===-1 && !s.S.sel && $('#toast').textContent.includes('סוף הסיור') && $('#eTour').getAttribute('aria-pressed')==='false');
      go('#eTour'); go('#eTour'); is('stopped by its own button', 'pWater', s.tour.tourI===-1 && !s.S.sel);
      go('#eTour'); go('[data-elem=pEarth]'); is('a tool chosen by hand', 'pWater,pEarth', s.tour.tourI===-1 && s.S.sel.e==='pEarth'); go('[data-elem=pEarth]');
      go('#eTour'); go('#tExplode'); go('#tExplode'); is('exploded view and back');
      go('#eTour'); go('#bAll'); is('everything together');
      go('#eTour'); go('#vTour'); is('the other tour, while it runs', 'pWater', s.tour.tourI===0 && s.tourList()===s.TOUR); go('#vTour'); is('and after it'); s.endIntro && s.endIntro(); if(s.INTRO) s.INTRO.on = false; sim.run(3, 50);
      go('#eTour'); go('#dTour'); if(els() || dm()!=='dirt,belief,tears') bad.push('the tour of the forms, started from this one: ' + els() + '/' + dm()); go('#eTour'); if(els()!=='pLife' || dm()) bad.push('and back to this one: ' + els() + '/' + dm()); go('#eTour'); is('and stopped');
      go('#eTour'); go('#tQuiz'); const q0 = !!$('#qzQ'); go('.qx'); is('the quiz', 'pWater', q0);
      go('#eTour'); go('#info [data-nav="1"]'); go('#info [data-eoff]'); if(els() || s.tour.tourI!==1 || !$('#info').hidden) bad.push('"off" on the card of a step: ' + els()); go('#eTour'); is('"off" on the card of a step, and the tour stopped');
      go('#eTour'); go('#info [data-nav="1"]'); const v = window.__saved; if(Object.keys(v.el).filter(k => v.el[k]).join()!=='pWater' || Object.keys(v.dmg).filter(k => v.dmg[k]).join()!=='karma' || v.sel) bad.push('the state saved in the middle: ' + JSON.stringify([v.el, v.sel]).slice(0, 90)); go('#eTour');
      // it goes on by itself, and can be paused
      go('#eTour'); let t = 0; while(s.tour.tourI===0 && t < 800){ sim.step(50); t++; } const n = s.tour.tourI; go('#info [data-tp]'); for(let k = 0; k < 800; k++) sim.step(50); const held = s.tour.tourI===n; go('#eTour'); is('paused, then stopped');
      return {N, start, out, bad, first:t/20, held}; });
    await p.context().close(); return {name, r}; };
  for(const {name, r} of await Promise.all([['desktop',1280,800,0], ['phone',390,844,1]].map(one))){
    check(r.start && r.N===7 && !r.out.length, `tour of the elements, ${name}: seven steps, each with its own tool and card`, r.out.slice(0, 3).join(' | '));
    check(!r.bad.length, `tour of the elements, ${name}: however it is left, what was shown before it comes back`, r.bad.slice(0, 4).join(' | '));
    check(r.first >= 8 && r.first <= 21 && r.held, `tour of the elements, ${name}: it goes on by itself and can be paused`, `${r.first} s for the first step`);
  }
}

// 6. the rest of the page
async function rest(b){
  const p = await open(b, 1280, 800);
  const r = await p.evaluate(() => { const s = window.__soul, sim = window.__sim, $ = q => document.querySelector(q), on = () => s.ELEM.filter(x => s.S.el[x.id]).map(x => x.id).join(), o = {}, seen = () => Object.keys(s.elObjs).filter(k => s.elObjs[k].g.visible).join(), go = q => { $(q).click(); s.settle(); sim.run(6, 50); };
    go('[data-elem=pFire]'); go('#info [data-nav="1"]'); o.next = on()==='pFire,pWater' && s.S.sel.e==='pWater'; go('#info [data-nav="1"]'); o.next2 = on()==='pFire,pEarth' && s.S.sel.e==='pEarth'; go('#info [data-nav="-1"]'); o.prev = on()==='pFire,pWater';
    go('#info [data-iso]'); o.iso = s.S.iso && seen()==='pWater'; go('#info [data-iso]'); o.isoOff = seen()==='pFire,pWater';
    o.desc = $('#cvDesc').textContent; go('#tExplode'); o.explode = s.S.explode && !seen(); go('#tExplode'); o.back = seen()==='pFire,pWater';
    s.select({t:'ruach'}); go('#info [data-iso]'); o.other = s.S.iso && !seen(); go('#info [data-iso]'); s.select(null);
    go('#tQuiz'); o.quiz = !!$('#qzQ') && !seen(); go('.qx'); o.after = seen()==='pFire,pWater'; go('#tQuiz'); go('[data-elem=pAir]'); o.leave = $('#quiz').hidden && s.S.sel.e==='pAir' && !$('#info').hidden; go('[data-elem=pAir]');
    o.saved = window.__saved; go('#eOff'); return o; });
  check(r.next && r.next2 && r.prev, 'previous / next goes through the tools, and takes away only what it switched on itself', JSON.stringify([r.next, r.next2, r.prev]));
  check(r.iso && r.isoOff && r.other && r.explode && r.back, 'isolation leaves only the chosen tool, or hides the tools when a layer stands alone; in the exploded view they wait', JSON.stringify([r.iso, r.isoOff, r.other, r.explode, r.back]));
  check(r.desc.includes('טיהור כולל ביסודות הבריאה: להבת כתר הבורא, מי הבריאה העיליים.'), 'screen readers: the tools that work now are told');
  check(r.quiz && r.after && r.leave, 'in the quiz no tool hides the layers; after it they are back; and choosing a tool ends the quiz', JSON.stringify([r.quiz, r.after, r.leave]));
  const f = await p.evaluate(() => { const s = window.__soul, sim = window.__sim, $ = q => document.querySelector(q), out = []; for(const [q, id] of [['יסוד האש','pFire'], ['יהלומי אור','pEarth'], ['מי הבריאה','pWater'], ['כל כלי הטיהור','all']]){
      document.querySelector('#eOff').click(); $('#tSearch').click(); const i = $('#srchIn'); i.value = q; i.dispatchEvent(new Event('input', {bubbles:true})); i.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', bubbles:true})); sim.run(3, 50); const on = s.ELEM.filter(x => s.S.el[x.id]).map(x => x.id).join(); if(!(s.S.sel && s.S.sel.e===id && on===(id==='all' ? s.ELEM.map(x => x.id).join() : id))) out.push(q + ' -> ' + JSON.stringify(s.S.sel) + ' ' + on); } document.querySelector('#eOff').click(); return out; });
  check(!f.length, 'search finds a tool by its name and by its element, and shows it', f.join(' | '));
  await p.context().close();

  // by keyboard: to the card, to its isolation button, and back to the button that opened it
  const k = await open(b, 1280, 800), at = q => k.evaluate(q => { window.__sim.run(3, 50); return document.activeElement.matches(q); }, q), press = async (q, key = 'Enter') => { if(q) await k.focus(q); await k.keyboard.press(key); };
  await k.evaluate(() => document.querySelector('[data-dfold=elem]').click()); await press('[data-elem=pLife]'); const f1 = await at('#infoTitle'); await press('#info [data-iso]'); const f2 = await at('#info [data-iso]') && await k.evaluate(() => window.__soul.S.iso && window.__soul.S.el.pLife);
  await press('#info [data-iso]'); await press('#info .x'); const f3 = await at('[data-elem=pLife]') && await k.evaluate(() => !window.__soul.S.sel && window.__soul.S.el.pLife);
  check(f1 && f2 && f3, 'by keyboard: a tool opens its card, the isolation keeps the focus, and closing the card brings it back to the tool', JSON.stringify([f1, f2, f3])); await k.context().close();

  // a saved state comes back, and one that is not right does no harm
  for(const [what, el, sel, want] of [['two tools, one of them chosen', {pFire:true, pWater:true}, {e:'pWater'}, 'pFire,pWater/pWater'], ['all of them', Object.fromEntries(IDS.map(x => [x, true])), {e:'all'}, IDS.join() + '/all'], ['a tool chosen that is off, and one that is not known', {nonsense:true, pAir:true}, {e:'pFire'}, 'pAir/']]){
    const q = await open(b, 1280, 800, {data:Object.assign({}, r.saved, {el, sel, dopen:{elem:true}})}), v = await q.evaluate(() => { const s = window.__soul; return {on:s.ELEM.filter(x => s.S.el[x.id]).map(x => x.id).join() + '/' + (s.S.sel ? s.S.sel.e : ''), keys:Object.keys(s.S.el).length, open:!document.getElementById('eBox').hidden}; });
    check(v.on===want && v.keys===6 && v.open, 'a saved state: ' + what, JSON.stringify(v)); await q.context().close(); }
  // a state that was saved before there were elements
  const old = Object.assign({}, r.saved); delete old.el; const q = await open(b, 1280, 800, {data:old}); const v = await q.evaluate(() => { const s = window.__soul; return s.ELEM.filter(x => s.S.el[x.id]).length + '/' + Object.keys(s.S.el).length; }); check(v==='0/6', 'a state that was saved before there were elements: all of them are off', v); await q.context().close();
}

// 7. together with the forms of damage
async function treat(b){
  const p = await open(b, 1280, 800);
  const r = await p.evaluate(() => { const s = window.__soul, sim = window.__sim, $ = q => document.querySelector(q), o = {}, go = q => { $(q).click(); sim.run(3, 50); }, forms = () => s.DMG.filter(d => s.S.dmg[d.id]).map(d => d.id).join();
    go('[data-elem=pLife]'); o.none = !$('#info [data-dgo]'); go('[data-dmg=tears]'); go('[data-dmg=belief]'); go('[data-elem=pFire]'); s.settle(); sim.run(3, 50); o.both = forms()==='belief,tears' && s.S.sel.e==='pFire' && s.dmgObjs.tears.g.visible && s.elObjs.pFire.g.visible;
    const b = $('#info [data-dgo=restore]'); o.btn = !!b; b.click(); o.run = s.DM.run && s.S.dmode==='restore'; let t = 0; while(s.DM.run && t++ < 400) sim.step(50); sim.run(3, 50); o.after = s.S.dmode==='after' && s.elObjs.pFire.g.visible && s.S.sel.e==='pFire' && s.dmgI('tears', 0)===0;
    go('#info [data-dgo=before]'); o.back = s.S.dmode==='before' && s.S.sel.e==='pFire'; go('#info [data-eoff]'); o.off = forms()==='belief,tears' && !s.S.el.pFire && s.S.el.pLife; return o; });
  check(Object.values(r).every(Boolean), 'a tool beside the forms of damage: the repair can be started from its card, the tool goes on working after it, and turning it off leaves the forms', JSON.stringify(r));
  await p.context().close();
}

// 8. reduced motion
async function still(){
  const b = await launch(), p = await open(b, 420, 420, {draw:true, reduce:true}), bad = [];
  for(const id of [...IDS, 'all']){ const r = await p.evaluate(id => { const s = window.__soul, sim = window.__sim, idle = () => { const d = s.R.render; s.R.render = () => {}; sim.run(40, 50); s.R.render = d; }; for(const x of s.ELEM) s.S.el[x.id] = id==='all' || x.id===id; s.select({e:id}, true); s.S.auto = false; idle(); const a = sim.shot(); idle(); const c = sim.shot();      // the first wait: the model makes room for the card
      for(const x of s.ELEM) s.S.el[x.id] = false; const z = sim.shot(); return [100*sim.diff(a, z)/(a.length/4), sim.diff(a, c, 3)]; }, id); if(!(r[0] > 1 && r[1]===0)) bad.push(id + ' ' + r.join('/')); }
  // the figure is seen through all six of them, in both looks: its chest and belly, beside the tube of light, stand out from what is behind them, and are not burnt to white
  const fig = await p.evaluate(() => { const s = window.__soul, sim = window.__sim, V = new THREE.Vector3(), W = s.R.domElement.width, H = s.R.domElement.height, out = {}; for(const x of s.ELEM) s.S.el[x.id] = true; s.select({e:'all'}, true); s.S.auto = false; s.S.vortex = false;
    for(const g of [false, true]){ s.S.glow = g; s.sync(); const d0 = s.R.render; s.R.render = () => {}; sim.run(40, 50); s.R.render = d0; const pic = f => { s.S.fig = f; s.sync(); return sim.shot(); }, a = pic(true), z = pic(false), at = y => { V.set(0, y, 0).project(s.cam); return [(V.x + 1)/2*W, (1 - V.y)/2*H]; }; let n = 0, all = 0, white = 0;
      const [cx, y1] = at(.45), [, y0] = at(-.1), u = (y0 - y1)/.55; for(let y = Math.round(y1); y < y0; y++) for(let x = Math.round(cx - .15*u); x < cx + .15*u; x++){ if(Math.abs(x - cx) < .065*u) continue; const k = (y*W + x)*4; all++; if(Math.abs(a[k]-z[k]) + Math.abs(a[k+1]-z[k+1]) + Math.abs(a[k+2]-z[k+2]) > 45) n++; if(Math.min(a[k], a[k+1], a[k+2]) > 247) white++; }
      out[g ? 'bright' : 'usual'] = [Math.round(100*n/all), Math.round(100*white/all)]; } return out; });
  check(Object.values(fig).every(([seen, white]) => seen > 72 && white < 12), 'all six together: the figure is seen through them, and is not burnt to white, also in the bright colours', Object.entries(fig).map(([k, v]) => `${k}: ${v[0]}% of the chest stands out, ${v[1]}% white`).join('; '));
  await b.close(); check(!bad.length, 'reduced motion: every tool is a whole picture that stands still', bad.join(' | '));
}

// 9. calm movement. A flash: a place grows clearly lighter (by a tenth of the full light) and darker again. More than three in a second can harm people who are sensitive to light (WCAG 2.3.1).
// Measured in areas of 2.5% of the picture, which is much stricter than the quarter of the middle of the view that the rule speaks of
async function calm(){
  const one = async (list, glow) => { const b = await launch(), p = await open(b, 480, 300, {draw:true}), out = [];
    for(const id of list) out.push([id + (glow ? ', bright colours' : ''), await p.evaluate(({id, glow}) => { const s = window.__soul, sim = window.__sim, O = s.O, draw = s.R.render; s.S.glow = glow; for(const x of s.ELEM) s.S.el[x.id] = id==='all' || x.id===id; s.select({e:id}, true); s.S.auto = false; s.sync(); s.R.render = () => {}; for(let k = 0; k < 9; k++){ sim.jump(); s.settle(); sim.step(20); } s.R.render = draw;
        const cv = s.R.domElement, c = document.createElement('canvas'), W = 8, H = 5, g = (c.width = 64, c.height = 40, c.getContext('2d', {willReadFrequently:true})), F = [], lin = v => { v /= 255; return v <= .04045 ? v/12.92 : Math.pow((v + .055)/1.055, 2.4); };
        for(let k = 0; k < 60; k++){ sim.step(100/3); s.R.render(s.scene, s.cam); g.fillStyle = '#0b1140'; g.fillRect(0, 0, 64, 40); g.drawImage(cv, 0, 0, 64, 40); const d = g.getImageData(0, 0, 64, 40).data, L = new Float32Array(W*H); for(let y = 0; y < 40; y++) for(let x = 0; x < 64; x++){ const i = (y*64 + x)*4; L[(y >> 3)*W + (x >> 3)] += (.2126*lin(d[i]) + .7152*lin(d[i+1]) + .0722*lin(d[i+2]))/64; } F.push(L); }
        let worst = 0; for(let i = 0; i < W*H; i++){ let lo = F[0][i], hi = lo, dir = 0, n = 0; for(const L of F){ const v = L[i]; if(dir >= 0){ hi = Math.max(hi, v); if(hi - v >= .1 && v < .8){ n++; dir = -1; lo = v; continue; } } if(dir <= 0){ lo = Math.min(lo, v); if(v - lo >= .1 && lo < .8){ n++; dir = 1; hi = v; } } } worst = Math.max(worst, n/2/(F.length/30)); } return +worst.toFixed(2); }, {id, glow})]);
    await b.close(); return out; };
  const r = (await Promise.all([one(['pLife','pAir','pFire'], false), one(['pWater','pEarth','pDrain','all'], false), one(['pFire','pEarth','all'], true)])).flat();
  check(r.every(x => x[1] <= 3), 'the movement is calm: no area flashes more than three times a second', r.map(x => `${x[0]} ${x[1]}/s`).join(', '));
}

// 10. a browser without WebGL2
async function older(b){
  const p = await open(b, 420, 520, {draw:true, old:true}), before = errs.length;
  const r = await p.evaluate(() => { const s = window.__soul, w = window.__sim, gl = s.R.getContext(), a = w.shot(); s.ELEM.forEach(x => s.S.el[x.id] = true); s.sync(); w.shot(); s.setT(3); const c = w.shot(); return {one:!(window.WebGL2RenderingContext && gl instanceof WebGL2RenderingContext), built:Object.keys(s.elObjs).length, seen:w.diff(a, c)/(a.length/4)}; });
  check(r.one && r.built===6 && r.seen > .02 && errs.length===before, 'an older browser with only WebGL1: all six tools are drawn, with no error in the shaders', `${(r.seen*100).toFixed(0)}% of the picture changed`);
  await p.context().close();
}

run({folder, together, tour, rest, names, treat, tools, still, calm, older});      // ONLY=names,tour runs only these
