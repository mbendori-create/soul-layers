// Live check of the hosted app: phone load, installability, service worker, offline reload, desktop load.
const { chromium } = require('playwright');
const URL = process.argv[2];
const OUT = process.argv[3];
const ARGS = ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const ready = p => p.waitForFunction(() => !document.getElementById('load'), null, {timeout: 240000});
const watch = p => { const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message.slice(0, 200))); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); }); return errs; };
(async () => {
  const b = await chromium.launch({args: ARGS});
  const res = {};
  // phone, first visit
  const ctx = await b.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 1, locale: 'he-IL'});
  const p = await ctx.newPage();
  const errs = watch(p);
  let t = process.hrtime.bigint();
  await p.goto(URL, {waitUntil: 'load', timeout: 180000});
  await ready(p);
  res.phoneReadyS = Number(process.hrtime.bigint() - t) / 1e9;
  await p.waitForFunction(async () => { const r = await navigator.serviceWorker.getRegistration(); return !!(r && r.active) && !!navigator.serviceWorker.controller; }, null, {timeout: 60000, polling: 1000}).catch(() => {});
  await p.waitForTimeout(3000);
  const cdp = await ctx.newCDPSession(p);
  const man = await cdp.send('Page.getAppManifest').catch(e => ({err: e.message}));
  const inst = await cdp.send('Page.getInstallabilityErrors').catch(e => ({err: e.message}));
  res.manifestUrl = man.url; res.manifestErrors = man.errors;
  res.installabilityErrors = inst.installabilityErrors || inst;
  res.sw = await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return r ? {active: !!r.active, scope: r.scope, controlling: !!navigator.serviceWorker.controller} : null; });
  res.cached = await p.evaluate(async () => { const ks = await caches.keys(); const out = {}; for (const k of ks) { const c = await caches.open(k); out[k] = (await c.keys()).map(r => r.url.replace(location.origin, '')); } return out; });
  res.title = await p.title();
  await p.screenshot({path: OUT + '/live_phone.png'});
  res.phoneErrors = errs.splice(0);
  // phone, offline reload
  await ctx.setOffline(true);
  try {
    t = process.hrtime.bigint();
    await p.reload({waitUntil: 'load', timeout: 180000});
    await ready(p);
    res.offline = 'ok';
    res.offlineReadyS = Number(process.hrtime.bigint() - t) / 1e9;
    res.offlineTitle = await p.title();
    await p.screenshot({path: OUT + '/live_phone_offline.png'});
  } catch (e) { res.offline = 'fail: ' + e.message.slice(0, 160); }
  res.offlineErrors = errs.splice(0).filter(s => !/ERR_INTERNET_DISCONNECTED/.test(s));
  await ctx.close();
  // desktop
  const dctx = await b.newContext({viewport: {width: 1280, height: 800}, deviceScaleFactor: 1, locale: 'he-IL'});
  const d = await dctx.newPage();
  const derrs = watch(d);
  t = process.hrtime.bigint();
  await d.goto(URL, {waitUntil: 'load', timeout: 180000});
  await ready(d);
  res.desktopReadyS = Number(process.hrtime.bigint() - t) / 1e9;
  await d.waitForTimeout(4000);
  await d.screenshot({path: OUT + '/live_desktop.png'});
  res.desktopErrors = derrs;
  await dctx.close();
  await b.close();
  console.log(JSON.stringify(res, null, 1));
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
