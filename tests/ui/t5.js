// Touch-capable test runner.
// usage: VW='{"width":390,"height":844}' MOBILE=1 node t5.js steps.json [url-hash]
// steps: [{do:'eval' (js) | 'click' (sel) | 'tap' or 'dtap' (x, y) | 'tapjs' (js returning {x,y}) | 'drag' (from, to) |
//          'dragjs' (js returning {x,y}, dx, dy) | 'two' fingers (from, to: two points each) | 'key' (key) | 'rotate' (vw),
//          wait:ms, post:'js returning JSON', shot:'name'}]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
// screenshots go to tests/ui/out/ unless OUT is set; the page is the single-file build unless URL is set
const OUT = (process.env.OUT || path.join(__dirname, 'out')) + '/';
fs.mkdirSync(OUT, {recursive: true});
(async () => {
  const b = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const vw = process.env.VW ? JSON.parse(process.env.VW) : {width:390,height:844};
  const mobile = process.env.MOBILE === '1';
  const ctx = await b.newContext({viewport:vw, deviceScaleFactor:1, isMobile:mobile, hasTouch:mobile});
  const p = await ctx.newPage();
  const errs = [];
  p.on('console', m => { if(m.type()==='error' || m.type()==='warning') errs.push(m.type()+': '+m.text().slice(0,300)); });
  p.on('pageerror', e => errs.push('PAGEERR '+e.message));
  const hash = process.argv[3] || '#hq&dbg';
  await p.goto((process.env.URL || 'file://' + path.resolve(__dirname, '../../soul_architecture_360_pro.html'))+hash);
  await p.waitForFunction(() => !document.getElementById('load'), null, {timeout:120000});
  const cdp = await ctx.newCDPSession(p);
  p.on('download', d => console.log('DOWNLOAD', d.suggestedFilename()));
  const touch = async (type, pts) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: pts.map(([x,y],i)=>({x, y, id:i}))});
  const steps = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  for(const s of steps){
    try{
      if(s.do==='eval') await p.evaluate(s.js);
      else if(s.do==='tap'){ await touch('touchStart', [[s.x,s.y]]); await p.waitForTimeout(60); await touch('touchEnd', []); }
      else if(s.do==='dtap'){ for(let k=0;k<2;k++){ await touch('touchStart', [[s.x,s.y]]); await p.waitForTimeout(50); await touch('touchEnd', []); await p.waitForTimeout(110); } }
      else if(s.do==='click') await p.evaluate(sel => { const e = document.querySelector(sel); if(!e) throw new Error('no '+sel); e.click(); }, s.sel);
      else if(s.do==='drag'){
        const n = s.steps || 10, [x0,y0] = s.from, [x1,y1] = s.to;
        await touch('touchStart', [[x0,y0]]);
        for(let i=1;i<=n;i++){ await p.waitForTimeout(s.dt || 25); await touch('touchMove', [[x0+(x1-x0)*i/n, y0+(y1-y0)*i/n]]); }
        await p.waitForTimeout(30); await touch('touchEnd', []);
      }
      else if(s.do==='two'){ // two-finger move: from [[x,y],[x,y]] to [[x,y],[x,y]]
        const n = s.steps || 10;
        await touch('touchStart', s.from);
        for(let i=1;i<=n;i++){ await p.waitForTimeout(25); await touch('touchMove', s.from.map(([x,y],k)=>[x+(s.to[k][0]-x)*i/n, y+(s.to[k][1]-y)*i/n])); }
        await p.waitForTimeout(30); await touch('touchEnd', []);
      }
      else if(s.do==='tapjs'){ const pt = await p.evaluate(s.js); if(!pt) throw new Error('no point'); console.log((s.shot||'tapjs'), 'tap at', JSON.stringify(pt)); await touch('touchStart', [[pt.x,pt.y]]); await p.waitForTimeout(60); await touch('touchEnd', []); }
      else if(s.do==='dragjs'){ const pt = await p.evaluate(s.js); if(!pt) throw new Error('no point'); const n = s.steps||10; await touch('touchStart', [[pt.x,pt.y]]); for(let i=1;i<=n;i++){ await p.waitForTimeout(s.dt||25); await touch('touchMove', [[pt.x+(s.dx||0)*i/n, pt.y+(s.dy||0)*i/n]]); } await p.waitForTimeout(30); await touch('touchEnd', []); }
      else if(s.do==='key') await p.keyboard.press(s.key);
      else if(s.do==='rotate'){ await p.setViewportSize(s.vw); }
    }catch(e){ console.log((s.shot||s.do), 'STEP-ERR', e.message.slice(0,200)); }
    await p.waitForTimeout(s.wait ?? 3000);
    if(s.post){ try{ console.log(s.shot||s.do, JSON.stringify(await p.evaluate(s.post))); }catch(e){ console.log(s.shot||s.do, 'POST-ERR', e.message.slice(0,200)); } }
    if(s.shot){ await p.screenshot({path:OUT+s.shot+'.png'}); console.log('shot', s.shot); }
  }
  console.log(errs.join('\n'));
  await b.close();
})();
