// Opens a version of the soul-layers model so that two versions can be compared: a clock that moves only when it is told to, and the same "chance" every time.
// Used by guard.cjs, speed.cjs and layers.cjs.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');

const launch = () => chromium.launch({ args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });

// Every place in the code that asks for a random number gets a stream of its own, named after the text in front of it. So a new effect that also uses chance
// does not shift the points of all the others, and what differs in the picture is what was really changed.
const HEAD = `<script>(()=>{ const S={}; window.__rnd=k=>{ let a=S[k]===undefined?k:S[k]; a=a+0x6D2B79F5|0; S[k]=a; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
 let now=1000, q=[]; window.requestAnimationFrame=f=>{ q.push(f); return q.length; }; window.cancelAnimationFrame=()=>{}; performance.now=()=>now; window.__step=(ms=50)=>{ now+=ms; const l=q; q=[]; for(const f of l) f(now); }; })();</script>`;
function prepare(from, to){
  let t = fs.readFileSync(from, 'utf8'); const i = t.search(/const stage\s*=\s*\$\(/); if(i < 0) throw Error('this file does not look like the model: ' + from);
  const seen = {}, hash = s => { let h = 2166136261; for(const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h | 0; }, code = t.slice(i); let out = '', at = 0;
  for(const m of code.matchAll(/Math\.random\(\)/g)){ const k = code.slice(Math.max(0, m.index - 40), m.index).replace(/\s+/g, ' '); seen[k] = (seen[k] || 0) + 1; out += code.slice(at, m.index) + `__rnd(${hash(k + seen[k])})`; at = m.index + 13; }
  t = t.slice(0, i) + out + code.slice(at); const j = t.indexOf('<head>') + 6; fs.writeFileSync(to, t.slice(0, j) + HEAD + t.slice(j)); return to;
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
    torus:() => has(s.torObjs.map(o => o.g)), vortex:() => has(column, tubes, spiral), egg:() => has(fountain), figure:() => s.scene.children.filter(c => c.material === s.vm),
    walls:() => has(s.shells.flatMap(h => [h.mesh, h.env && h.env.mesh])), blessing:() => has(s.shells.filter(h => h.t.id === 'bracha').flatMap(h => [h.mesh, h.env && h.env.mesh])),
    meridians:() => has(s.meridians), crowns:() => has(s.crownTop), creator:() => has(s.crSrc, s.crHalo) };
  const under = (o, L) => { for(let q = o; q; q = q.parent) if(L.includes(q)) return true; return false; };
  const grid = f => { const L = s.shells.flatMap(h => ['gn', 'gw', 'hat'].map(k => h.u && h.u[k])).filter(Boolean), v = L.map(u => u.value); L.forEach(u => { u.value = 0; }); const r = f(); L.forEach((u, i) => { u.value = v[i]; }); return r; };
  const canvas = document.createElement('canvas'), cx = canvas.getContext('2d', { willReadFrequently:true });
  const grab = () => { const v = R.domElement; canvas.width = v.width; canvas.height = v.height; cx.drawImage(v, 0, 0); return cx.getImageData(0, 0, v.width, v.height); };
  const G = window.G = { first, canvas, PART, under, draw, errs:[],
    reset(){ if(S.torus) s.setTorus(false); if(S.q) s.setQ(0); const w = JSON.parse(JSON.stringify(first)); for(const k in w) S[k] = w[k]; S.auto = false; s.sync(); },
    // the same moment in every version, whatever was shown before it: the camera stands, everything that glides has arrived (ten seconds pass), and the clock of the movement shows v.t seconds
    look(v){ G.reset(); if(s.setT) s.setT(v.t ?? 20); __step(0); if(v.js) (0, eval)('(s,S,click)=>{' + v.js + '}')(s, S, id => { const b = document.getElementById(id); if(b) b.click(); }); s.sync(); S.auto = false;
      const c = () => { O.th = O.tth = v.th ?? .4; O.ph = O.tph = v.ph ?? 1.4; O.d = O.td = v.d; O.ty = O.tty = v.ty || 0; };
      for(let i = 0; i < 200; i++){ c(); __step(50); } for(let i = 0; i < 2; i++){ if(s.setT) s.setT(v.t ?? 20); if(s.settle) s.settle(); c(); __step(0); } },
    // draws this moment: the whole picture, only one part on black, the picture without some parts, or (lines) without the grid lines
    render(o = {}){ const on = o.only && PART[o.only](), off = (o.without || []).flatMap(k => PART[k]()), vis = s.scene.children.map(c => [c, c.visible]);
      vis.forEach(([c]) => { if(c.isCamera || c.isLight) return; if(on ? !on.includes(c) : off.includes(c)) c.visible = false; }); R.setClearColor(on ? 0 : 0x050820, 1);
      try{ draw(s.scene, s.cam); }finally{ vis.forEach(([c, v]) => { c.visible = v; }); } },
    pic(o){ if(o && o.lines) grid(() => G.render(o)); else G.render(o); return grab(); },
    url(o){ G.pic(o); return canvas.toDataURL('image/png'); },
    // a part as a picture. Alone on black, or (over) the light that it adds to all the other layers: a part can look strong on black and still be lost behind them. The grid lines can only be seen this way, and the walls are drawn without them, so that each is judged by itself.
    part(k, over){ if(!over && k !== 'grid') return G.url({ only:k, lines:k === 'walls' || k === 'blessing' }); const a = G.pic({}), b = G.pic(k === 'grid' ? { lines:true } : { without:[k] }).data, d = a.data, m = k === 'grid' ? 3 : 1; for(let i = 0; i < d.length; i++) if(i % 4 < 3) d[i] = Math.min(255, Math.max(0, d[i] - b[i])*m); cx.putImageData(a, 0, 0); return canvas.toDataURL('image/png'); },
  };
  return Object.keys(PART).filter(k => { try{ return !PART[k]().length; }catch(e){ return true; } });      // the parts that were not found
}

// o: {w, h, phone}. Returns the page; p.errs are the errors of the page and of the shaders, p.missing the parts that were not found
async function open(b, file, o = {}){
  const c = await b.newContext({ viewport:{ width:o.w || 460, height:o.h || 360 }, isMobile:!!o.phone, hasTouch:!!o.phone, deviceScaleFactor:o.dpr || 1 }), p = await c.newPage(); p.errs = []; const err = s => { p.errs.push(String(s).slice(0, 300)); if(o.onError) o.onError(String(s).slice(0, 300)); };
  p.on('pageerror', e => err(e.message)); p.on('console', m => { if(m.type() === 'error' || /THREE|INVALID_/.test(m.text())) err(m.text()); });
  // nothing is drawn while the page is loading: without a graphics card that is what takes the time
  await p.addInitScript(() => { window.__idle = true; for(const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) if(C) for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']) if(C.prototype[k]){ const f = C.prototype[k]; C.prototype[k] = function(...a){ if(!window.__idle) return f.apply(this, a); }; } });
  await p.goto('file://' + path.resolve(file) + '#dbg&hq', { timeout:180000 });
  await p.waitForFunction(() => { if(window.__step) __step(50); return !document.getElementById('load') && window.__soul; }, null, { timeout:180000, polling:50 });
  p.missing = await p.evaluate(handles); await p.evaluate(() => { window.__idle = false; }); return p;
}

// The parts, each alone on black, where a change can not hide behind the other layers. rule: one of the user's rules protects this part.
const TOR = way => `s.setTorus(true,'${way}')`;
const PARTS = [
  { part:'torus', he:'שדה הטורוס', rule:'torus', views:[{ he:'הכוכב, מלמעלה', d:30, ph:.06, t:20, js:TOR('up') }, { he:'שני הקצוות יחד, מלמעלה', d:30, ph:.06, t:23.3, js:TOR('both') }, { he:'האור שהוא מוסיף מעל כל הרבדים', d:30, t:21.7, js:TOR('up'), over:true }] },
  { part:'vortex', he:'הוורטקס', rule:'vortex', views:[{ he:'מקרוב: הצינורות', d:.55, ty:1.25 }, { he:'מקרוב, חצי שנייה אחרי', d:.55, ty:1.25, t:20.5 }, { he:'האור שהוא מוסיף מעל כל הרבדים', d:4.77, over:true }, { he:'מלמעלה', d:4.6, ph:.9 }] },
  { part:'grid', he:'קווי הרשת על המעטפות', rule:'grid', views:[{ he:'ליד הדמות', d:4.6, ph:1.3 }, { he:'בין רבדי הנשמה', d:24, ph:1.3 }, { he:'מרחוק', d:130, ph:1.3 }] },
  { part:'figure', he:'הדמות', rule:'figure', views:[{ he:'הפנים', d:.62, th:.35, ph:1.5, ty:.74 }, { he:'היד', d:.75, th:.5, ph:1.5, ty:-.12 }, { he:'היד השנייה', d:.75, th:-.6, ph:1.5, ty:-.12 }, { he:'הגוף בעור', d:2.6, th:.35, ph:1.5 }, { he:'מאחור', d:2.6, th:3.5, ph:1.5 }, { he:'הגוף בזהב', d:2.2, th:-.5, js:'S.fmode=0' }, { he:'הגוף בזכוכית', d:2.2, th:.9, ph:1.5, js:'S.fmode=2' }] },
  { part:'egg', he:'המזרקה של ביצת הזהב', rule:'egg', views:[{ he:'רגע אחד', d:5.2 }, { he:'שתי שניות אחרי', d:5.2, t:22 }] },
  { part:'blessing', he:'שדות הברכה', views:[{ he:'מרחוק', d:700 }] },
  { part:'walls', he:'המעטפות והגופים שבתוכן', rule:'dimming', views:[{ he:'כל הרבדים', d:30 }, { he:'ליד הדמות', d:4.77 }] },
  { part:'meridians', he:'המרידיאנים', views:[{ he:'על הגוף', d:2.6, th:.35, ph:1.5 }] },
  { part:'crowns', he:'הכתרים', views:[{ he:'מקרוב', d:3.4, ph:1.45 }] },
  { part:'creator', he:'אורות הבורא', views:[{ he:'מרחוק', d:900 }] },
];

// Looks: the whole picture as a visitor sees it. js runs with s = __soul, S = its state and click(id) = press a button. base: the same look without the button.
const LOOKS = [
  { id:'opening', he:'המבט הפותח, קרוב', d:4.77, th:.55, ph:1.36 },
  { id:'all', he:'כל הרבדים', d:30 },
  { id:'far', he:'הכול מרחוק, עד שדות הברכה', d:700 },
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
  { id:'damage', he:'צורות פגיעה', d:5, js:"for(const k of ['dirt','holes','channels']) if(k in S.dmg) S.dmg[k]=true" },
  { id:'elements', he:'יסודות הבריאה', d:9, js:"if(S.el) for(const k of Object.keys(S.el).slice(0,2)) S.el[k]=true" },
];
module.exports = { launch, prepare, open, LOOKS, PARTS };
