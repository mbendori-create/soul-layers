// Opens a version of the soul-layers model so that two versions can be compared: a clock that moves only when it is told to, and the same "chance" every time.
// Used by guard.cjs, speed.cjs and layers.cjs.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');

const launch = () => chromium.launch({ args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });

// Every place in the code that asks for a random number gets a stream of its own, named after the text in front of it. So a new effect that also uses chance does not
// shift the points of all the others. like: the approved version. A place whose text was edited keeps the stream that it has there, as long as the places around it can still be matched.
const HEAD = `<script>(()=>{ const S={}; window.__rnd=k=>{ let a=S[k]===undefined?k:S[k]; a=a+0x6D2B79F5|0; S[k]=a; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
 let now=1000, q=[]; window.requestAnimationFrame=f=>{ q.push(f); return q.length; }; window.cancelAnimationFrame=()=>{}; performance.now=()=>now; window.__step=(ms=50)=>{ now+=ms; const l=q; q=[]; for(const f of l) f(now); }; })();</script>`;
const START = /const stage\s*=\s*\$\(/, RND = /Math\.random\(\)/g, hash = s => { let h = 2166136261; for(const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h | 0; };
function chance(file){
  const t = fs.readFileSync(file, 'utf8'), i = t.search(START); if(i < 0) throw Error('this file does not look like the model: ' + file);
  const seen = {}, L = [...t.slice(i).matchAll(RND)].map(m => { const k = t.slice(Math.max(i, i + m.index - 40), i + m.index).replace(/\s+/g, ' '); seen[k] = (seen[k] || 0) + 1; return { at:i + m.index, key:hash(k + seen[k]) }; }); return { t, L };
}
function match(A, B){      // the longest common row of keys; between two matched places, the same number of unmatched ones are taken in order
  const n = A.length, m = B.length, D = Array.from({ length:n + 1 }, () => new Uint16Array(m + 1)); for(let i = n - 1; i >= 0; i--) for(let j = m - 1; j >= 0; j--) D[i][j] = A[i].key === B[j].key ? D[i+1][j+1] + 1 : Math.max(D[i+1][j], D[i][j+1]);
  let i = 0, j = 0, x = 0, y = 0; const close = (p, q) => { if(p - x === q - y) for(; x < p; x++, y++) B[y].key = A[x].key; x = p + 1; y = q + 1; };
  while(i < n && j < m) if(A[i].key === B[j].key){ close(i, j); i++; j++; } else if(D[i+1][j] >= D[i][j+1]) i++; else j++; close(n, m);
}
function prepare(from, to, like){
  const { t, L } = chance(from); if(like) match(chance(like).L, L); let out = '', at = 0; for(const m of L){ out += t.slice(at, m.at) + `__rnd(${m.key})`; at = m.at + 13; } out += t.slice(at);
  const j = out.indexOf('<head>') + 6; fs.writeFileSync(to, out.slice(0, j) + HEAD + out.slice(j)); return to;
}

// what the pages can do for the scripts: window.G
function handles(){
  const s = window.__soul, S = s.S, O = s.O, R = s.R, draw = R.render.bind(R), first = JSON.parse(JSON.stringify(S)); R.render = () => {};      // from here on only G draws
  if(s.SM) Object.defineProperty(s.SM, 'drift', { get:() => 0, set(){} });                      // the camera's small breath stands still
  document.body.classList.add('pres'); window.dispatchEvent(new Event('resize')); for(let i = 0; i < 12; i++) __step(50);
  // the parts of the model, each as a list of objects of the scene
  const tubes = [], points = []; s.scene.traverse(o => { if(o.isLineSegments && o.geometry.attributes.tk) tubes.push(o); if(o.isPoints) points.push(o); });
  const top = o => { while(o && o.parent && o.parent !== s.scene) o = o.parent; return o; }, has = (...l) => l.flat().filter(Boolean).map(top);
  const column = s.vxm ? s.scene.children.filter(c => c.material === s.vxm) : [], fountain = s.fountain || points.find(p => p.renderOrder === 5), spiral = s.spiral || points.find(p => p.parent === s.scene && p.material.uniforms && p.material.uniforms.Y);
  const PART = {
    torus:() => has(s.torObjs.map(o => o.g)), vortex:() => has(column, tubes, spiral), egg:() => has(fountain), figure:() => s.scene.children.filter(c => c.material === s.vm), aura:() => s.scene.children.filter(c => c.material === s.vm),
    walls:() => has(s.shells.flatMap(h => [h.mesh, h.env && h.env.mesh])), blessing:() => has(s.shells.filter(h => h.t.id === 'bracha').flatMap(h => [h.mesh, h.env && h.env.mesh])),
    meridians:() => has(s.meridians), crowns:() => has(s.crownTop), creator:() => has(s.crSrc, s.crHalo) };
  // layer:chaya = only this layer; others:chaya = all the layers but this one; more than one: chaya+goral
  const part = k => { if(PART[k]) return PART[k](); const [n, ids] = k.split(':'), L = ids.split('+'); return has(s.shells.filter(h => (n === 'layer') === L.includes(h.t.id)).flatMap(h => [h.mesh, h.env && h.env.mesh])); };
  const under = (o, L) => { for(let q = o; q; q = q.parent) if(L.includes(q)) return true; return false; };
  const grid = f => { const L = s.shells.flatMap(h => ['gn', 'gw', 'hat'].map(k => h.u && h.u[k])).filter(Boolean), v = L.map(u => u.value); L.forEach(u => { u.value = 0; }); const r = f(); L.forEach((u, i) => { u.value = v[i]; }); return r; };
  const canvas = document.createElement('canvas'), cx = canvas.getContext('2d', { willReadFrequently:true });
  const grab = () => { const v = R.domElement; canvas.width = v.width; canvas.height = v.height; cx.drawImage(v, 0, 0); return cx.getImageData(0, 0, v.width, v.height); };
  const G = window.G = { first, canvas, PART, under, draw, errs:[],
    reset(){ if(S.torus) s.setTorus(false); if(S.q) s.setQ(0); if(S.explode && s.setExplode) s.setExplode(false); if(S.sel && s.select) s.select(null, false); const w = JSON.parse(JSON.stringify(first)); for(const k in w) S[k] = w[k]; S.auto = false; s.sync(); },
    // the same moment in every version, whatever was shown before it: the camera stands, everything that glides has arrived (ten seconds pass), and the clock of the movement shows v.t seconds. own: the camera goes where the model takes it
    look(v){ G.reset(); if(s.setT) s.setT(v.t ?? 20); __step(0); if(v.js) (0, eval)('(s,S,click)=>{' + v.js + '}')(s, S, id => { const b = document.getElementById(id); if(b) b.click(); }); s.sync(); S.auto = false;
      const c = () => { if(v.own) return; O.th = O.tth = v.th ?? .4; O.ph = O.tph = v.ph ?? 1.4; O.d = O.td = v.d; O.ty = O.tty = v.ty || 0; };
      for(let i = 0; i < 200; i++){ c(); __step(50); } for(let i = 0; i < 2; i++){ if(s.setT) s.setT(v.t ?? 20); if(s.settle) s.settle(); c(); __step(0); } },
    // draws this moment: the whole picture, only one part on black, the picture without some parts, or (lines) without the grid lines
    render(o = {}){ const on = o.only && part(o.only), off = (o.without || []).flatMap(part), vis = s.scene.children.map(c => [c, c.visible]);
      vis.forEach(([c]) => { if(c.isCamera || c.isLight) return; if(on ? !on.includes(c) : off.includes(c)) c.visible = false; }); R.setClearColor(on ? 0 : 0x050820, 1);
      try{ draw(s.scene, s.cam); }finally{ vis.forEach(([c, v]) => { c.visible = v; }); } },
    pic(o){ if(o && o.lines) grid(() => G.render(o)); else G.render(o); return grab(); },
    url(o){ G.pic(o); return canvas.toDataURL('image/png'); },
    // a part as a picture. Alone on black, or (over) the light that it adds to all the other layers: a part can look strong on black and still be lost behind them. The grid lines are the walls with them, less the walls without them, and the walls are drawn without them, so that each is judged by itself.
    // but: layers that were meant to change; walls and grid lines are then judged without them
    part(k, over, but){ if(!over && k !== 'grid') return G.url({ only:k === 'walls' && but ? 'others:' + but : k, lines:k === 'walls' || k === 'blessing' }); const w = k === 'grid' ? !over ? { only:but ? 'others:' + but : 'walls' } : but ? { without:['layer:' + but] } : {} : {}, a = G.pic(w), b = G.pic(k === 'grid' ? { ...w, lines:true } : { without:[k] }).data, d = a.data, m = k === 'grid' ? 3 : 1; for(let i = 0; i < d.length; i++) if(i % 4 < 3) d[i] = Math.min(255, Math.max(0, d[i] - b[i])*m); cx.putImageData(a, 0, 0); return canvas.toDataURL('image/png'); },
  };
  // the protections, the forms of damage and the elements are built only when they are first shown, from the same streams of chance: all of them are built now, always in the same order (the model builds one form in every frame)
  for(const o of [S.prot, S.dmg, S.el]) for(const k in o || {}) o[k] = true; s.sync(); for(let i = Object.keys(S.dmg || {}).length + 9; i > 0; i--) __step(50); G.reset(); __step(50);
  return Object.keys(PART).filter(k => { try{ return !PART[k]().length; }catch(e){ return true; } });      // the parts that were not found
}

// o: {w, h, phone, dpr, hash, bare (the page as a visitor gets it, without the handles)}. Returns the page; p.errs are the errors of the page and of the shaders, p.missing the parts that were not found
async function open(b, file, o = {}){
  const c = await b.newContext({ viewport:{ width:o.w || 460, height:o.h || 360 }, isMobile:!!o.phone, hasTouch:!!o.phone, deviceScaleFactor:o.dpr || 1 }), p = await c.newPage(); p.errs = []; const err = s => { p.errs.push(String(s).slice(0, 300)); if(o.onError) o.onError(String(s).slice(0, 300)); };
  p.on('pageerror', e => err(e.message)); p.on('console', m => { if(m.type() === 'error' || /THREE|INVALID_/.test(m.text())) err(m.text()); });
  // nothing is drawn while the page is loading: without a graphics card that is what takes the time
  await p.addInitScript(() => { window.__idle = true; for(const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) if(C) for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']) if(C.prototype[k]){ const f = C.prototype[k]; C.prototype[k] = function(...a){ if(!window.__idle) return f.apply(this, a); }; } });
  await p.goto('file://' + path.resolve(file) + (o.hash ?? '#dbg&hq'), { timeout:180000 });
  await p.waitForFunction(bare => { if(window.__step) try{ __step(50); }catch(e){ window.__stopped = String(e && e.message || e).slice(0, 200); return true; } return !document.getElementById('load') && (bare || window.__soul); }, !!o.bare, { timeout:180000, polling:50 });
  const stopped = await p.evaluate(() => window.__stopped); if(stopped) err('התנועה נעצרת: ' + stopped); if(o.bare) return p; if(stopped) throw Error('התנועה נעצרת: ' + stopped);
  p.missing = await p.evaluate(handles); await p.evaluate(() => { window.__idle = false; }); return p;
}

// The page as a visitor opens it: no special address, so with the opening film and with the sharpness that follows the speed. Frames come fast, then very slowly, then fast again.
// Returns the sharpness (pixels of the picture for every pixel of the page) along the way: a version that gives up sharpness sooner, or does not come back, is seen here.
async function visit(b, file, o){
  const p = await open(b, file, { ...o, hash:'', bare:true }), r = p.errs.some(e => /נעצרת/.test(e)) ? { sharp:[] } : await p.evaluate(() => { const c = [...document.querySelectorAll('canvas')].sort((x, y) => y.clientWidth*y.clientHeight - x.clientWidth*x.clientHeight)[0], L = [], run = (n, ms) => { for(let i = 0; i < n; i++) __step(ms); L.push(+(c.width/c.clientWidth).toFixed(2)); };
    // an error in a frame stops the movement for a visitor for good
    try{ run(40, 16); for(let i = 0; i < 8; i++) run(30, 70); for(let i = 0; i < 6; i++) run(80, 16); window.__idle = false; __step(16); }catch(e){ return { sharp:L, stopped:String(e && e.message || e).slice(0, 200) }; } return { sharp:L }; });
  const errs = [...p.errs, ...(r.stopped ? ['התנועה נעצרת: ' + r.stopped] : [])]; await p.context().close(); return { sharp:r.sharp, errs };
}

// The page around the model, without the model itself: the panel in its full length, the buttons, the names of the layers. On a phone: closed, and with the sheet open.
async function panel(b, file, o){
  const p = await open(b, file, { ...o, bare:true }), one = async () => 'data:image/png;base64,' + (await p.screenshot({ animations:'disabled', caret:'hide', timeout:60000 })).toString('base64'),
    // some of the page moves by the real clock: wait until two pictures in a row are the same
    shot = async () => { let u = await one(); for(let i = 0; i < 8; i++){ await p.waitForTimeout(350); await run(3); const v = await one(); if(v === u) return v; u = v; } return u; }, run = n => p.evaluate(n => { const s = __soul, O = s.O; s.S.auto = false; for(let i = 0; i < n; i++){ O.th = O.tth = .4; O.ph = O.tph = 1.4; O.d = O.td = 30; O.ty = O.tty = 0; if(s.setT) s.setT(20); __step(50); } }, n);
  await p.addStyleTag({ content:'canvas{visibility:hidden!important}#hint,#toast{display:none!important}' });      // the hints come and go by the real clock
  await run(60); const out = [];
  if(o.phone){ out.push(await shot()); await p.evaluate(() => { __soul.ctlSheet.set('full', false); }); await run(40); out.push(await shot()); }
  else { const h = await p.evaluate(() => { const a = document.getElementById('panel'); return a ? a.scrollHeight : 0; }); await p.setViewportSize({ width:o.w, height:Math.min(5000, Math.max(o.h, h + 40)) }); await run(40); out.push(await shot()); }
  await p.context().close(); return out;
}

// The parts, each alone on black, where a change can not hide behind the other layers. rule: one of the user's rules protects this part.
const TOR = way => `s.setTorus(true,'${way}')`;
const PARTS = [
  { part:'torus', he:'שדה הטורוס', rule:'torus', views:[{ he:'הכוכב, מלמעלה', d:30, ph:.06, t:20, js:TOR('up') }, { he:'שני הקצוות יחד, מלמעלה', d:30, ph:.06, t:23.3, js:TOR('both') }, { he:'האור שהוא מוסיף מעל כל הרבדים', d:30, t:21.7, js:TOR('up'), over:true }] },
  { part:'vortex', he:'הוורטקס', rule:'vortex', views:[{ he:'מקרוב: הצינורות', d:.55, ty:1.25 }, { he:'מקרוב, חצי שנייה אחרי', d:.55, ty:1.25, t:20.5 }, { he:'האור שהוא מוסיף מעל כל הרבדים', d:4.77, over:true }, { he:'מלמעלה', d:4.6, ph:.9 }] },
  { part:'grid', he:'קווי הרשת על המעטפות', rule:'grid', views:[{ he:'ליד הדמות', d:4.6, ph:1.3 }, { he:'בין רבדי הנשמה', d:24, ph:1.3 }, { he:'מרחוק', d:130, ph:1.3 }, { he:'האור שהם מוסיפים מעל כל השאר', d:24, ph:1.3, over:true }] },
  { part:'figure', he:'הדמות', rule:'figure', views:[{ he:'הפנים', d:.62, th:.35, ph:1.5, ty:.74 }, { he:'היד', d:.75, th:.5, ph:1.5, ty:-.12 }, { he:'היד השנייה', d:.75, th:-.6, ph:1.5, ty:-.12 }, { he:'הגוף בעור', d:2.6, th:.35, ph:1.5 }, { he:'מאחור', d:2.6, th:3.5, ph:1.5 }, { he:'הגוף בזהב', d:2.2, th:-.5, js:'S.fmode=0' }, { he:'הגוף בזכוכית', d:2.2, th:.9, ph:1.5, js:'S.fmode=2' }] },
  { part:'aura', he:'ההילה וגופי האור, בלי הגוף', views:[{ he:'מקרוב', d:3.4, th:.35, ph:1.5, js:'S.fig=false' }, { he:'מהצד', d:4.6, th:1.4, ph:1.4, t:22, js:'S.fig=false' }] },
  { part:'egg', he:'המזרקה של ביצת הזהב', rule:'egg', views:[{ he:'רגע אחד', d:5.2 }, { he:'שתי שניות אחרי', d:5.2, t:22 }] },
  { part:'blessing', he:'שדות הברכה', views:[{ he:'מרחוק', d:700 }] },
  { part:'walls', he:'המעטפות והגופים שבתוכן', rule:'dimming', views:[{ he:'כל הרבדים', d:30 }, { he:'ליד הדמות', d:4.77 }, { he:'מרחוק', d:130 }] },
  { part:'meridians', he:'המרידיאנים', views:[{ he:'על הגוף', d:2.6, th:.35, ph:1.5 }] },
  { part:'crowns', he:'הכתרים', views:[{ he:'מקרוב', d:3.4, ph:1.45 }] },
  { part:'creator', he:'אורות הבורא', views:[{ he:'מרחוק', d:900 }] },
];

// Looks: the whole picture as a visitor sees it. From inside the model many layers are not drawn at all (at 30 only 43 of the 89 walls), so "all the layers" means together, not all. js runs with s = __soul, S = its state and click(id) = press a button. base: the same look without the button.
const LOOKS = [
  { id:'opening', he:'המבט שבו המודל נפתח', d:24, th:.55, ph:1.36 },
  { id:'together', he:'"הכל ביחד": כל השכבות, עד שדות הברכה', d:791.5, dp:1150.6 },      // where the button puts the camera; dp: on a phone
  { id:'near', he:'הדמות והרבדים שסביבה', d:4.77, th:.55, ph:1.36 },
  { id:'all', he:'בין רבדי הנשמה', d:30 },
  { id:'top', he:'מבט מלמעלה', d:30, ph:.3 },
  { id:'body', he:'הגוף מקרוב (עור)', d:2.6, th:.35, ph:1.5 },
  { id:'gold', he:'הגוף בזהב', d:2.2, th:-.5, js:'S.fmode=0' },
  { id:'glass', he:'הגוף בזכוכית', d:2.2, th:.9, ph:1.5, js:'S.fmode=2' },
  { id:'torus', he:'שדה הטורוס מעל הרבדים', d:30, js:"s.setTorus(true,'up')" },
  { id:'noflow', he:'בלי זרימה, עם הטורוס', d:12, js:"click('tNoFlow'); s.setTorus(true,'both')", base:"s.setTorus(true,'both')", button:'בלי זרימה' },
  { id:'goldcrown', he:'כתר זהב', d:3.4, ph:1.45, js:"click('tGold')", base:'', button:'כתר זהב' },
  { id:'contrast', he:'ניגודיות גבוהה', d:30, js:"click('tContrast')", base:'', button:'ניגודיות גבוהה' },
  { id:'glow', he:'צבעים בהירים וזוהרים', d:30, js:"click('tGlow')", base:'', button:'צבעים בהירים וזוהרים' },
  { id:'bright', he:'בהירות 2', d:12, js:'S.bright=2' },
  { id:'cut', he:'חתך עומק', d:9, js:'S.cut=.6' },
  { id:'quality', he:'איכות גבוהה במיוחד, הגוף מקרוב', d:2.6, th:.35, ph:1.5, js:'s.setQ(2)' },
  { id:'explode', he:'מבט מפורק', own:true, js:'s.setExplode(true)' },
  { id:'walls', he:'רק המעטפות', d:9, js:"S.mode='shells'" },
  { id:'bodies', he:'רק הגופים', d:9, js:"S.mode='bodies'" },
  { id:'selected', he:'רובד אחד נבחר', d:9, js:"s.select({t:'ruach',b:2}, false)" },
  { id:'protections', he:'כל ההגנות', d:9, js:'for(const k in S.prot) S.prot[k]=true' },
  { id:'damage', he:'צורות פגיעה, חצי אחד', d:5, js:'Object.keys(S.dmg || {}).forEach((k, i) => { if(i % 2 === 0) S.dmg[k] = true; })' },
  { id:'damage2', he:'צורות פגיעה, החצי השני', d:5, js:'Object.keys(S.dmg || {}).forEach((k, i) => { if(i % 2) S.dmg[k] = true; })' },
  { id:'elements', he:'כל יסודות הבריאה', d:9, js:'for(const k in S.el || {}) S.el[k]=true' },
];
module.exports = { launch, prepare, open, visit, panel, LOOKS, PARTS };
