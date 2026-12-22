// node rec.js <page> <outdir> <w> <h> <kind> <from> <to> <total>
const { chromium } = require('playwright'); const fs = require('fs');
const [,, FILE, OUT, W, H, KIND, A, B, N] = process.argv;
(async () => { fs.mkdirSync(OUT, {recursive:true});
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p = await b.newPage({viewport:{width:+W,height:+H}}); const errs = []; await p.addInitScript(() => { let a = 20261222; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; });      // the same points in every run, so that the parts of the film join p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://'+FILE+'#dbg&hq',{timeout:90000}); await p.waitForFunction(() => !document.getElementById('load') && window.__soul, null, {timeout:90000});
  await p.evaluate(() => { const s = window.__soul; Object.assign(s.S,{auto:false,breath:false,creator:true}); s.sync(); s.settle(); document.body.style.fontFamily; return document.fonts.ready.then(() => 1); });
  const t0 = Date.now();
  for(let i=+A;i<+B;i++){
    const u = await p.evaluate(({i,N,KIND}) => new Promise(res => { const s = window.__soul, O = s.O, x = i/(N-1), ss = (a,b,v) => { v = Math.min(1,Math.max(0,(v-a)/(b-a))); return v*v*(3-2*v); }, mix = (a,b,k) => a+(b-a)*k;
      let th, ph, d, ty, tm;
      if(KIND==='journey'){ const e = mix(x, ss(0,1,x), .55); d = Math.exp(mix(Math.log(.92), Math.log(s.fitCreator()*1.0), e)); th = mix(.42, 1.35, x); ph = mix(1.5, 1.36, ss(0,.4,x)); ty = .74*(1-ss(.0,.24,x)); tm = 4 + x*12; }
      else { d = 2.75; th = mix(.30,.62,ss(0,1,x)); ph = 1.42; ty = .12; tm = 4 + i/24; }
      const cam = () => { O.tth=O.th=th; O.tph=O.ph=ph; O.td=O.d=d; O.tty=O.ty=ty; s.setT(tm); }; cam();
      requestAnimationFrame(() => { const c = document.createElement('canvas'), v = s.R.domElement; c.width = v.width; c.height = v.height; const g = c.getContext('2d'); g.fillStyle = '#050820'; g.fillRect(0,0,c.width,c.height); g.drawImage(v,0,0);
        if(KIND==='journey'){ const L = [['הגוף','והצ׳קרות שמאירות אותו',0,1.9],['הילה','השדה הראשון · 7 גופי הנפש',2.2,4.6],['רוח','עולם היצירה · שדות 8–12',5.6,11.5],['נשמה','עולם הבריאה',14,26],['חיה','עולם האצילות',31,54],['יחידה','עולם אדם קדמון',63,100],['נשמה אלוהית','עולמות אור אין-סוף',125,225],['אלוהות נשמתית','עוטפת את הכול',265,440],['הבורא','',520,1e9]];
          for(const [a,bb,lo,hi] of L){ const l = Math.log(d), k = Math.min(lo ? ss(Math.log(lo)-.02,Math.log(lo)+.22,l) : 1, hi>1e8 ? 1 : 1-ss(Math.log(hi)-.2,Math.log(hi),l)); if(k<=0) continue;
            const W = c.width, H = c.height; g.save(); const gr = g.createLinearGradient(0,H*.80,0,H); gr.addColorStop(0,'rgba(5,8,32,0)'); gr.addColorStop(1,`rgba(5,8,32,${.82*k})`); g.fillStyle = gr; g.fillRect(0,H*.80,W,H*.2);
            g.globalAlpha = k; g.direction = 'rtl'; g.textAlign = 'center'; g.shadowColor = 'rgba(5,8,32,.95)'; g.shadowBlur = 12; g.fillStyle = '#ffeec2'; g.font = `700 ${Math.round(W*.092)}px "Frank Ruhl Libre"`; g.fillText(a, W/2, H*.925); g.fillStyle = '#dfe6ff'; g.font = `400 ${Math.round(W*.04)}px Assistant`; g.fillText(bb, W/2, H*.96); g.restore(); } }
        res(c.toDataURL('image/jpeg',.93)); }); }), {i,N:+N,KIND});
    fs.writeFileSync(`${OUT}/${String(i).padStart(4,'0')}.jpg`, Buffer.from(u.split(',')[1],'base64')); }
  console.log('done', A, B, Math.round((Date.now()-t0)/(B-A)), 'ms per frame', errs.length ? errs.join('\n') : 'no errors'); await b.close(); })().catch(e => { console.log('FAIL', e.message); process.exit(1); });
