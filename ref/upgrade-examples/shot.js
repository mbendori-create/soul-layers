// node shot.js <page> <outprefix> <w> <h> <shots.json|inline json>   shot {n,th,ph,d,ty,set,only,tm}
const { chromium } = require('playwright'); const fs = require('fs');
const [,, FILE, OUT, W, H, SH] = process.argv; const shots = JSON.parse(fs.existsSync(SH) ? fs.readFileSync(SH,'utf8') : SH);
(async () => { const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p = await b.newPage({viewport:{width:+W,height:+H},deviceScaleFactor:+(process.env.DSF||1)}); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if(m.type()==='error'||/THREE|INVALID_/.test(m.text())) errs.push(m.text().slice(0,900)); });
  await p.goto('file://'+FILE+'#dbg&hq',{timeout:90000}); await p.waitForFunction(() => !document.getElementById('load') && window.__soul, null, {timeout:90000});
  for(const q of shots){ const t0 = Date.now();
    const r = await p.evaluate(q => new Promise(res => { const s = window.__soul; Object.assign(s.S,{auto:false,breath:false}); if(q.set) new Function('s',q.set)(s); s.S.auto=false; s.sync(); let k=0;
      const cam = () => { const O=s.O; O.tth=O.th=q.th??O.th; O.tph=O.ph=q.ph??1.5; O.td=O.d=q.d??2.6; O.tty=O.ty=q.ty??0; };
      const f = () => { cam(); s.settle(); s.setT && s.setT(q.tm??3); if(++k<3) return requestAnimationFrame(f); const was=[]; if(q.only) s.scene.children.forEach(o => { if(o.material!==s.vm && o.renderOrder!==-100){ was.push([o,o.visible]); o.visible=false; } });
        const on0 = s.vm.uniforms.on.value.slice(); if(q.only===2) s.vm.uniforms.on.value.fill(0);
        const t1=performance.now(); s.R.render(s.scene,s.cam); const c=document.createElement('canvas'), v=s.R.domElement; c.width=v.width; c.height=v.height; const x=c.getContext('2d'); x.fillStyle='#050820'; x.fillRect(0,0,c.width,c.height); x.drawImage(v,0,0); const ms=performance.now()-t1;
        on0.forEach((a,i)=>s.vm.uniforms.on.value[i]=a); was.forEach(([o,a])=>o.visible=a); res({u:c.toDataURL('image/png'),ms:Math.round(ms),sz:[v.width,v.height]}); }; requestAnimationFrame(f); }), q);
    fs.writeFileSync(`${OUT}_${q.n}.png`, Buffer.from(r.u.split(',')[1],'base64')); console.log(q.n, r.sz.join('x'), 'render', r.ms, 'ms, all', Date.now()-t0); }
  console.log('errors:', errs.length ? errs.join('\n') : 'none'); await b.close(); })().catch(e => { console.log('FAIL', e.message); process.exit(1); });
