#!/usr/bin/env node
// A page that measures two versions on the user's own device, the only place where "smooth" can really be checked.
//   node device-test.cjs approved.html new.html smooth.html        two built files, and the page to write
// He opens it on the device where the model feels heavy, presses one button, and sends a screenshot. Both versions are loaded side by side and drawn in turns; nothing leaves his device.
const fs = require('fs');
const [,, a, b, out = 'device-test.html'] = process.argv; if(!a || !b || !fs.existsSync(a) || !fs.existsSync(b)){ console.log('node device-test.cjs approved.html new.html smooth.html'); process.exit(3); }

// inside each version: waits for orders from the page around it
function inside(){
  const nap = () => new Promise(r => requestAnimationFrame(r)), px = new Uint8Array(4); let draw, s;
  const DO = {
    hold(on){ s.R.render = on ? () => {} : draw; if(on){ s.S.auto = false; if('breath' in s.S) s.S.breath = false; s.sync(); } },
    async fps(){ s.R.render = draw; let n = 0, a = performance.now(); while(performance.now() - a < 2500){ await nap(); n++; } const f = n/(performance.now() - a)*1000; DO.hold(true); return f; },
    async look(v){ const O = s.O; if(v.all){ document.getElementById('bAll').click(); for(let i = 0; i < 20; i++) await nap(); v = { th:.4, ph:1.4, d:O.td }; } s.S.auto = false; for(let i = 0; i < 30; i++){ O.th = O.tth = v.th; O.ph = O.tph = v.ph; O.d = O.td = v.d; O.ty = O.tty = 0; if(s.settle) s.settle(); await nap(); } },
    cost(){ const g = s.R.getContext(), a = performance.now(); if(g.isContextLost()) throw Error('המכשיר לא הצליח להחזיק את שתי הגרסאות יחד'); let n = 0; do { draw(s.scene, s.cam); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); n++; } while(performance.now() - a < 45); return (performance.now() - a)/n; },
    size(){ const g = s.R.getContext(); return g.drawingBufferWidth + '×' + g.drawingBufferHeight; } };
  addEventListener('message', async e => { const { id, order, v } = e.data || {}; if(e.source !== parent || !DO[order]) return; let r, bad; try{ r = await DO[order](v); }catch(x){ bad = String(x.message || x); } parent.postMessage({ id, r, bad }, '*'); });
  const ready = () => { s = window.__soul; if(!s || document.getElementById('load')) return setTimeout(ready, 200); draw = s.R.render.bind(s.R); parent.postMessage({ ready:true }, '*'); }; ready();
}
// the page around the two versions
function outside(DOC){
  const $ = i => document.getElementById(i), F = [], back = {}; let n = 0, came = 0;
  const ask = (k, order, v) => new Promise((yes, no) => { back[++n] = [yes, no]; F[k].contentWindow.postMessage({ id:n, order, v }, '*'); }), med = a => [...a].sort((x, y) => x - y)[a.length >> 1], f1 = v => v.toFixed(v < 10 ? 1 : 0);
  addEventListener('message', e => { if(!F.some(f => f.contentWindow === e.source)) return; const d = e.data || {}; if(d.ready){ if(++came === 2){ $('go').disabled = false; $('go').textContent = 'התחלת הבדיקה'; } } else if(back[d.id]){ const [yes, no] = back[d.id]; delete back[d.id]; d.bad ? no(Error(d.bad)) : yes(d.r); } });
  const say = (t, k) => { $('body').innerHTML = '<p></p><progress max="1"></progress>'; $('body').firstChild.textContent = t; $('body').lastChild.value = k; }, front = async k => { for(const i of [0, 1]){ await ask(i, 'hold', i !== k); F[i].style.visibility = i === k ? 'visible' : 'hidden'; } };
  const VIEWS = [['המבט שבו המודל נפתח', { th:.55, ph:1.36, d:24 }], ['הגוף מקרוב', { th:.35, ph:1.5, d:2.6 }], ['הכל ביחד', { all:true }]];
  async function run(){
    say('סופר כמה תמונות בשנייה המכשיר מצייר היום…', .04); await ask(1, 'hold', true); await ask(0, 'hold', true); const fps = await ask(0, 'fps'), res = [];
    for(const [i, [name, v]] of VIEWS.entries()){ say('מודד: ' + name, (i + .4)/3.2); await ask(0, 'look', v); await ask(1, 'look', v); const T = [[], [], []], end = performance.now() + 9000; for(const k of [0, 1]) await ask(k, 'cost');
      for(let r = 0; r < 9 && (r < 3 || performance.now() < end); r++) for(const j of r % 2 ? [2, 1, 0] : [0, 1, 2]) T[j].push(await ask(j === 1 ? 1 : 0, 'cost')); const [a, b, c] = T.map(med); res.push({ name, a:(a + c)/2, b, off:Math.abs(a - c) }); }
    const sum = k => res.reduce((x, r) => x + r[k], 0), noise = sum('off')/sum('a')*100, gain = (1 - sum('b')/sum('a'))*100, size = await ask(0, 'size'); await front(1);
    $('body').innerHTML = `<p><b>${gain > noise + 3 ? `הגרסה החדשה קלה יותר ב-${gain.toFixed(0)}%` : gain < -noise - 3 ? `הגרסה החדשה כבדה יותר ב-${(-gain).toFixed(0)}%` : 'אין הבדל שאפשר להרגיש'}</b>. היום המכשיר מצייר ${f1(fps)} תמונות בשנייה.</p><table><tr><th>זמן לתמונה, באלפיות שנייה</th><th>היום</th><th>החדשה</th></tr>${res.map(r => `<tr><td>${r.name}</td><td>${f1(r.a)}</td><td>${f1(r.b)}</td></tr>`).join('')}</table><p>רעש המדידה: ${noise.toFixed(0)}%. גודל הציור: <bdi>${size}</bdi>.</p><p>צלם מסך ושלח לי. אפשר גם להחליף ולהרגיש בעצמך:</p><div class="row"><button id="old">היום</button><button id="new" aria-pressed="true">החדשה</button><button id="again">שוב</button></div>`;
    const set = async k => { await front(k); $('old').setAttribute('aria-pressed', k === 0); $('new').setAttribute('aria-pressed', k === 1); }; $('old').onclick = () => set(0); $('new').onclick = () => set(1); $('again').onclick = go; window.__result = { fps, gain, noise, res, size };
  }
  const go = () => run().catch(e => { $('body').innerHTML = '<p></p>'; $('body').firstChild.textContent = 'הבדיקה נעצרה: ' + e.message; window.__result = { stopped:e.message }; }); $('go').onclick = go;
  DOC.forEach((h, i) => { const f = document.createElement('iframe'); f.srcdoc = h; f.title = i ? 'הגרסה החדשה' : 'הגרסה של היום'; f.style.visibility = i ? 'hidden' : 'visible'; F[i] = f; document.body.prepend(f); });
}
const version = f => { let t = fs.readFileSync(f, 'utf8'); const put = (x, y, what) => { if(t.split(x).length !== 2) throw Error(`${f}: ${what} was not found; repair the text in device-test.cjs`); t = t.replace(x, () => y); };
  put('if(/dbg/.test(location.hash)) window.__soul = ', 'window.__soul = ', 'the handle of the model'); put('else if(!/dbg/.test(location.hash) || /intro/.test(location.hash)) startIntro();', '', 'the opening film'); const k = t.lastIndexOf('</body>'); return t.slice(0, k) + `<script>(${inside})();</script>` + t.slice(k); };
try{ const docs = JSON.stringify([version(a), version(b)]).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');
fs.writeFileSync(out, `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>בדיקת חלקות: רבדי הנשמה</title><style>
html,body{margin:0;height:100%;background:#050820;color:#fff;font:16px/1.5 "Assistant","Segoe UI",Arial,sans-serif;overflow:hidden}iframe{position:fixed;inset:0;width:100%;height:100%;border:0}#box{position:fixed;inset-inline:12px;bottom:max(12px,env(safe-area-inset-bottom));margin-inline:auto;max-width:460px;max-height:calc(100% - 24px);overflow:auto;box-sizing:border-box;background:#0a1038f2;border:1px solid #5b6bd0;border-radius:18px;padding:16px 18px;box-shadow:0 10px 40px #000a}h1{margin:0 0 4px;font-size:21px;line-height:1.2}p{margin:6px 0}b{color:#ffd65a}
button{font:inherit;font-weight:700;min-height:46px;padding:8px 18px;border-radius:12px;border:1px solid #8ea0ff;background:#1b2470;color:#fff;cursor:pointer}#go{background:#ffd65a;color:#1a1200;border-color:#ffd65a;width:100%;margin-top:6px}#go:disabled{opacity:.6}button:focus-visible{outline:3px solid #fff;outline-offset:2px}.row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.row button{flex:1}button[aria-pressed=true]{background:#fff;color:#0a1038}table{width:100%;border-collapse:collapse;margin-top:8px;font-variant-numeric:tabular-nums}td,th{padding:5px 0;text-align:start;border-bottom:1px solid #ffffff2e;font-weight:400}td+td,th+th{padding-inline-start:16px}th{color:#c5ceff;font-size:14px}progress{width:100%;height:10px;accent-color:#ffd65a}
</style></head><body><section id="box" aria-live="polite"><h1>בדיקת חלקות במכשיר שלך</h1><div id="body"><p>הבדיקה מציירת את המודל של היום ואת הגרסה החדשה, לסירוגין, ומודדת כל אחת. זה לוקח בערך חצי דקה. בזמן הבדיקה התמונה עומדת במקום.</p><button id="go" disabled>טוען את שתי הגרסאות…</button></div></section><script>(${outside})(${docs});</script></body></html>`); console.log(`${out} (${Math.round(fs.statSync(out).size/1024)} KB)`); }catch(e){ console.log(e.message); process.exit(3); }
