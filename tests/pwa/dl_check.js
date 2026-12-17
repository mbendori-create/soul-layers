// Desktop: the download button of the hosted copy must still save the self-contained single file.
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
  const ctx = await b.newContext({viewport: {width: 1280, height: 800}, acceptDownloads: true});
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(process.argv[2], {waitUntil: 'load', timeout: 180000});
  await p.waitForFunction(() => !document.getElementById('load'), null, {timeout: 240000});
  const links = await p.evaluate(() => [...document.querySelectorAll('head link')].map(l => `${l.rel} ${l.getAttribute('href').slice(0, 30)}${l.hasAttribute('data-own') ? ' [own]' : ''}`));
  const [dl] = await Promise.all([p.waitForEvent('download', {timeout: 30000}), p.click('#bDl')]);
  const f = process.argv[3]; await dl.saveAs(f);
  const s = fs.readFileSync(f, 'utf8');
  console.log(JSON.stringify({
    pageLinks: links,
    download: dl.suggestedFilename(), bytes: s.length,
    hasStaticManifestLink: s.includes('href="manifest.webmanifest"'),
    hasStaticTouchIcon: s.includes('href="apple-touch-icon.png"'),
    hasHostedComment: s.includes('hosted copy'),
    hasDataManifest: /rel="manifest"[^>]*href="data:application\/manifest\+json/.test(s),
    hasDataTouchIcon: /rel="apple-touch-icon" href="data:image\/png;base64,/.test(s),
    hasThree: s.includes('<script id="lib"'), errs
  }, null, 1));
  await b.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
