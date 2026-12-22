// The journey film, frame by frame: node film.js <page> <outdir> <outW> <outH> <renderScale> <from> <to> <step> [stills]
// It draws the model at outW*renderScale, enlarges it smoothly, and writes the titles in full size.
const { chromium } = require('playwright'); const fs = require('fs');
const [,, FILE, OUT, W, H, K, A, B, STEP='1'] = process.argv; const FPS = 24;
(async () => { fs.mkdirSync(OUT, {recursive:true}); const errs = [];
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p = await b.newPage({viewport:{width:Math.round(W*K), height:Math.round(H*K)}}); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if(m.type()==='error' || /THREE|INVALID_/.test(m.text())) errs.push(m.text().slice(0,300)); });
  await p.addInitScript(() => { let a = 20261222; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; });      // the same points in every run, so that the parts of the film join
  await p.goto('file://'+FILE+'#dbg&hq', {timeout:90000}); await p.waitForFunction(() => !document.getElementById('load') && window.__soul, null, {timeout:90000});
  const info = await p.evaluate(({W,H,FPS}) => { const s = window.__soul, S = s.S, O = s.O; Object.defineProperty(s.SM, 'drift', {get:() => 0, set(){}});
    Object.assign(S, {auto:false, breath:false, creator:true, labels:false}); document.body.classList.add('pres'); s.sync(); dispatchEvent(new Event('resize')); s.settle();
    const raf = window.requestAnimationFrame; let last = null; window.requestAnimationFrame = f => { last = f; return 1; }; const pn = performance.now.bind(performance); let clock = pn() + 5000; const draw = s.R.render.bind(s.R);
    const tn = Math.tan(20*Math.PI/180), asp = W/H, fit = (a, m) => Math.max(a*1.32*1.06/(tn*.86), a*1.1/(tn*.94*asp))*m;
    // [name, line under it, distance, height, seconds of rest]
    ids = s.TOUR.map(x => x && x.t).filter((v, i, l) => v && l.indexOf(v)===i);
    window.__ids = ids; const o = id => s.tierOuter(id);
    window.__film = {s, S, O, fit, o, ids, draw, step(){ clock += 1000/FPS; const f = last; f(clock); }, W, H, FPS}; return {ids, R:ids.map(i => { try{ return o(i); }catch(e){ return null; } }), creator:s.fitCreator(), max:s.fitR(s.tierOuter(s.OUTER))}; }, {W:+W,H:+H,FPS});
  if(process.env.INFO){ console.log(JSON.stringify(info)); return b.close(); }
  await p.evaluate(() => { const F = window.__film, {s, fit, o} = F, port = F.H > F.W;
    const L = [['הגוף','והצ׳קרות שמאירות אותו', port ? 2.35 : 1.95, port ? .2 : .36], ['הילה','השדה הראשון ושבעת גופי הנפש', fit(o('hila'),.93), 0], ['רוח','עולם היצירה · שדות 8–12', fit(o('ruach'),1), 0], ['נשמה','עולם הבריאה · 12 רבדים', fit(o('neshama'),1), 0], ['חיה','עולם האצילות · 12 רבדים', fit(o('chaya'),1), 0], ['יחידה','עולם אדם קדמון · 12 רבדים', fit(o('yechida'),1), 0], ['נשמה אלוהית','עולמות אור אין-סוף', fit(o('elohit'),1), 0], ['אלוהות נשמתית','עוטפת את הכול', fit(o('elohut'),1), 0], ['הבורא','', s.fitCreator()*(port ? 1.0 : 1.02), 0]];
    F.L = L; const REST = 2, MOVE = 1.75, HEAD = 3.6, TAIL = 1.6, t0 = i => HEAD + i*(REST + MOVE); F.total = HEAD + REST + 8*(MOVE + REST) + TAIL; F.t0 = t0; F.REST = REST; F.MOVE = MOVE;
    const ss = (a, b, v) => { v = Math.min(1, Math.max(0, (v-a)/(b-a))); return v*v*(3-2*v); }, s5 = v => { v = Math.min(1, Math.max(0, v)); return v*v*v*(v*(v*6-15)+10); };
    F.at = t => { const D0 = port ? .92 : .8, k0 = s5((t - 1.3)/(HEAD - 1.3)); let lg = Math.log(D0*(1 - .05*ss(-1.5, 1.5, t))) + (Math.log(L[0][2]) - Math.log(D0*.95))*k0, ty = .69 + (L[0][3] - .69)*k0;      // from the face to the whole body
      for(let i = 1; i < L.length; i++){ const a = t0(i-1) + REST, k = s5((t - a)/MOVE); lg += (Math.log(L[i][2]) - Math.log(L[i-1][2]))*k; ty += (L[i][3] - L[i-1][3])*k; }
      const x = t/F.total; return {d:Math.exp(lg)*(1 + .012*Math.sin(t*.7)), ty, th:.42 + x*1.25, ph:1.5 - .13*ss(0, 9, t)}; };
    F.title = t => L.map((l, i) => { const a = i ? t0(i) - .55 : t0(0) - .1, z = i===L.length-1 ? 1e9 : t0(i) + REST + .25; return [l, Math.min(ss(a, a+.5, t), 1 - ss(z-.45, z, t))]; }).filter(v => v[1] > 0);
    F.open = t => 1 - ss(HEAD - 1.3, HEAD - .6, t); });
  const total = await p.evaluate(() => Math.round(window.__film.total*window.__film.FPS)); if(process.env.TOTAL){ console.log(total); return b.close(); }
  await p.evaluate(() => document.fonts.ready.then(() => Promise.all(['700 40px "Frank Ruhl Libre"','400 40px Assistant','600 40px Assistant'].map(f => document.fonts.load(f, 'אבג'))).then(() => 1)));
  await p.evaluate(() => { const F = window.__film; F.s.R.render = () => {}; for(let i = 0; i < 90; i++) F.step(); });      // the picture's margins come to rest before the first frame
  const t0 = Date.now(); let n = 0;
  for(let i = +A; i < Math.min(+B, total); i += +STEP){ const f = `${OUT}/${String(i).padStart(4,'0')}.jpg`; if(fs.existsSync(f)) continue; n++;
    const u = await p.evaluate(i => { const F = window.__film, {s, O, W, H} = F, t = i/F.FPS, c0 = F.at(t); s.R.render = () => {};
      const cam = () => { O.tth = O.th = c0.th; O.tph = O.ph = c0.ph; O.td = O.d = c0.d; O.tty = O.ty = c0.ty; s.CRE.on = 1; s.settle(); s.setT(4 + t); }; cam(); F.step(); cam(); s.R.render = F.draw; F.step();
      const c = document.createElement('canvas'), v = s.R.domElement; if(Math.abs(v.width/v.height - W/H) > .01) throw Error('the picture is stretched: ' + v.width + 'x' + v.height); const g = c.getContext('2d'); c.width = W; c.height = H; g.fillStyle = '#050820'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.drawImage(v, 0, 0, W, H);
      const u = Math.min(W, H), port = H > W; g.direction = 'rtl'; g.textAlign = 'center';
      const text = (a, b, y, k, big) => { if(k <= 0) return; g.save(); const y0 = H*(port ? .78 : .74), gr = g.createLinearGradient(0, y0, 0, H); gr.addColorStop(0, 'rgba(5,8,32,0)'); gr.addColorStop(1, `rgba(5,8,32,${.86*k})`); g.fillStyle = gr; g.fillRect(0, y0, W, H - y0); g.globalAlpha = k; g.shadowColor = 'rgba(5,8,32,.95)'; g.shadowBlur = u*.02;
        g.fillStyle = '#ffeec2'; g.font = `700 ${Math.round(u*big)}px "Frank Ruhl Libre"`; g.fillText(a, W/2, y); if(b){ g.fillStyle = '#e6ebff'; g.font = `600 ${Math.round(u*.042)}px Assistant`; g.fillText(b, W/2, y + u*.066); } g.restore(); };
      const y = H*(port ? .905 : .885); text('רבדי הנשמה', 'מסע מהגוף אל הבורא', y, F.open(t), .115); for(const [l, k] of F.title(t)) text(l[0], l[1], l[1] ? y : y + u*.03, k, .1);
      const fade = Math.max(.6*(1 - t/.5), (t - (F.total - .8))/.8, 0); if(fade > 0){ g.fillStyle = `rgba(5,8,32,${Math.min(1, fade)})`; g.fillRect(0, 0, W, H); }
      return c.toDataURL('image/jpeg', .94); }, i);
    fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); }
  console.log(`frames ${A}-${B} of ${total}: ${n} drawn, ${n ? Math.round((Date.now()-t0)/n) : 0} ms each, ${errs.length ? errs.join(' | ') : 'no errors'}`); await b.close(); })().catch(e => { console.log('FAIL', e.message.slice(0, 900)); process.exit(1); });
