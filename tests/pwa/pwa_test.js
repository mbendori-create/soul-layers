const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  for (const url of [process.argv[2], process.argv[3]]) {
    const ctx = await b.newContext({viewport:{width:390,height:844}, isMobile:true, hasTouch:true});
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if(m.type()==='error') errs.push(m.text().slice(0,200)); });
    await p.goto(url); await p.waitForFunction(() => !document.getElementById('load'), null, {timeout:120000});
    await p.waitForTimeout(6000);
    const cdp = await ctx.newCDPSession(p);
    const man = await cdp.send('Page.getAppManifest').catch(e => ({err:e.message}));
    const inst = await cdp.send('Page.getInstallabilityErrors').catch(e => ({err:e.message}));
    const sw = await p.evaluate(async () => { if(!navigator.serviceWorker || location.protocol==='file:') return 'n/a'; const r = await navigator.serviceWorker.getRegistration(); return r ? (r.active ? 'active' : r.installing ? 'installing' : 'waiting') : 'none'; });
    const mfHref = await p.evaluate(() => document.getElementById('mf').getAttribute('href').slice(0,60));
    console.log(url, JSON.stringify({manifestUrl:(man.url||'').slice(0,60), manifestErrors:man.errors, parsedName: man.data ? JSON.parse(man.data).name : null, installability:inst.installabilityErrors || inst, sw, mfHref, errs}));
    await ctx.close();
  }
  await b.close();
})();
