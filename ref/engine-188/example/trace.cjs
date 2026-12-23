// node trace.cjs <gpu|gl> <w> <h> <seconds> : how long each step of the loading takes
const { chromium } = require('playwright'); const [,,MODE,W,H,SEC]=process.argv;
const GPU=['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--ignore-gpu-blocklist','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-watchdog'], GL=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
setTimeout(()=>{ console.log('END'); process.exit(0); },+SEC*1000);
(async()=>{ const b=await chromium.launch({args:MODE==='gpu'?GPU:GL}); const p=await b.newPage({viewport:{width:+W,height:+H}}); const t0=Date.now(), L=(...a)=>console.log(((Date.now()-t0)/1000).toFixed(1)+'s',...a);
 p.on('pageerror',e=>L('PAGEERR',e.message.slice(0,1200))); p.on('console',m=>{ if(!/GPU stall/.test(m.text())) L(m.type(),m.text().slice(0,1800)); });
 await p.addInitScript(()=>{ const w=()=>{ const b=document.querySelector('#load b'); if(!b) return setTimeout(w,30); console.log('step: '+b.textContent); new MutationObserver(()=>console.log('step: '+b.textContent)).observe(b,{childList:true,characterData:true,subtree:true}); }; w(); });
 await p.goto('file://'+__dirname+'/example.html#dbg'+(MODE==='gpu'?'':'webgl')+(process.argv[6]||'')); await p.waitForFunction(()=>window.__ready,null,{timeout:0}); L('ready',await p.evaluate(()=>window.__ready)); process.exit(0); })();
