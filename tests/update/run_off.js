// Site switched off (every page 404, as when GitHub Pages is turned off) after the app was installed.
const { chromium } = require('playwright');
const http = require('http');
const PORT = +process.argv[2], DIR = process.argv[3], base = `http://localhost:${PORT}`;
const get = p => new Promise((ok, ko) => http.get(base + p, r => { r.resume(); r.on('end', ok); }).on('error', ko));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const ctx = await chromium.launchPersistentContext(DIR, { headless: true });
  async function launch(label) {
    const p = await ctx.newPage(); let ver = 'ERR';
    try { const r = await p.goto(base + '/soul-layers/', { waitUntil: 'load', timeout: 20000 }); ver = (await p.evaluate(() => document.body.dataset.ver)) || ('none, status ' + r.status()); } catch (e) { ver = 'ERR ' + e.message.slice(0, 60); }
    await sleep(3000);
    const st = await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return (navigator.serviceWorker.controller ? 'controlled' : 'not controlled') + ', worker ' + (r && r.active ? 'registered' : 'gone'); }).catch(() => '?');
    console.log(`${label.padEnd(36)} -> v${ver} (${st})`); await p.close();
  }
  await get('/__setver?v=1'); await launch('first visit (installs)');
  { const p = await ctx.newPage(); await p.goto(base + '/soul-layers/'); await p.evaluate(() => navigator.serviceWorker.ready); await sleep(2500); await p.close(); }
  await get('/__off?v=1'); console.log('--- site switched off: every /soul-layers/ path answers 404');
  await launch('launch 1 while off'); await launch('launch 2 while off'); await launch('launch 3 while off');
  await get('/__setver?v=2'); await get('/__off?v=0'); console.log('--- site back on with v2');
  await launch('launch 1 after it is back'); await launch('launch 2 after it is back');
  await ctx.close();
})().catch(e => { console.error('ERR', e); process.exit(1); });
