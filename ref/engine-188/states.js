// node states.js <page> <outprefix> <part> : the same moments of the model, with a clock and chance that are always the same
const { chromium } = require('playwright'); const fs=require('fs'); const [,,F,OUT,PART]=process.argv;
const click=q=>`document.querySelector('${q}').click()`;
const ST=[
 ['all','',.4,1.5,6],['wide','',.55,1.3,60],['far','',.55,1.3,400],['body','s.S.torus=false',.35,1.5,2.6],
 ['face','',.35,1.5,.62,.74],['bright',click('#tGlow'),.4,1.5,24],['contrast',click('#tContrast'),.4,1.5,24],
 ['noflow',click('#tNoFlow'),.4,1.5,6],['goldcrown',click('#tGold'),.4,1.35,3,.9],['goldbody',click('[data-fm="0"]'),.4,1.5,2.6],['glassbody',click('[data-fm="2"]'),.4,1.5,2.6],
 ['torus','s.setTorus(true)',.4,1.4,30],['level2','s.S.bright=2',.4,1.5,24],['explode','s.setExplode(true)',null],['cut','s.S.cut=1',.8,1.3,6],
 ['fire','s.S.el.fire=true;s.S.el.water=true',.4,1.5,5],['damage','const d=s.DMG.slice(0,8);d.forEach(x=>s.S.dmg[x.id]=true)',.4,1.5,5]];
(async()=>{ const [k,n]=PART.split('/').map(Number); const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const errs=new Set(); const p=await b.newPage({viewport:{width:420,height:640}}); p.on('pageerror',e=>errs.add(e.message)); p.on('console',m=>{ if(m.type()==='error'||(/THREE|INVALID_/.test(m.text())&&!/Context/.test(m.text()))) errs.add(m.text().slice(0,300)); });
 for(const [i,[name,set,th,ph,d,ty]] of ST.entries()){ if(i%n!==k) continue; await p.goto('file://'+F+'#dbg&hq'); await p.waitForFunction(()=>!document.getElementById('load')&&window.__soul,null,{timeout:60000});
  const u=await p.evaluate(([set,th,ph,d,ty])=>{ const s=__soul,O=s.O,S=s.S,draw=s.R.render; s.R.render=()=>{}; Object.defineProperty(s.SM,'drift',{get:()=>0,set(){}}); S.auto=S.breath=false; s.sync(); for(let i=0;i<20;i++) __step(50);
    if(set) new Function('s',set)(s); s.sync(); S.auto=false; const cam=()=>{ if(th!==null){ O.th=O.tth=th; O.ph=O.tph=ph; O.d=O.td=d; O.ty=O.tty=ty||0; } }; for(let i=0;i<80;i++){ cam(); __step(50); } s.settle(); cam(); __step(0);
    const t=[]; s.R.setClearColor(0x050820,1); s.R.render=draw; draw.call(s.R,s.scene,s.cam); const v=s.R.domElement,c=document.createElement('canvas'); c.width=v.width; c.height=v.height; c.getContext('2d').drawImage(v,0,0); return c.toDataURL(); },[set,th,ph,d,ty]);
  fs.writeFileSync(`${OUT}_${name}.png`,Buffer.from(u.split(',')[1],'base64')); }
 console.log(OUT.split('/').pop(),PART,'errors:',errs.size?[...errs].join(' | '):'none'); await b.close(); })().catch(e=>{ console.log('FAIL',e.message.slice(0,400)); process.exit(1); });
