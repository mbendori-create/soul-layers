// Update sequences against server.js. Prints what each launch shows and what the cache holds.
const { chromium } = require('playwright');
const http = require('http');
const PORT = +process.argv[2], SEQ = process.argv[3], DIR = process.argv[4];
const base = `http://localhost:${PORT}`;
const get = p => new Promise((ok, ko) => http.get(base + p, r => { r.resume(); r.on('end', ok); }).on('error', ko));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
(async () => {
  const ctx = await chromium.launchPersistentContext(DIR, { headless: true });
  const dump = p => p.evaluate(async () => {
    const out = [];
    for (const name of await caches.keys()) {
      const c = await caches.open(name);
      for (const k of await c.keys()) { const r = await c.match(k); const t = r ? await r.text() : ''; const m = t.match(/data-ver="(\d+)"/); if (m) out.push(name + ':' + k.url.replace(location.origin, '') + '=v' + m[1]); }
    }
    return out;
  });
  async function launch(pathq, label, expect, opts = {}) {
    const p = await ctx.newPage();
    let ver = 'ERR';
    try { await p.goto(base + pathq, { waitUntil: 'load', timeout: 20000 }); ver = await p.evaluate(() => document.body.dataset.ver); } catch (e) { ver = 'ERR ' + e.message.split('\n')[0].slice(0, 60); }
    await sleep(opts.wait || 2500);
    const d = ver.startsWith('ERR') ? [] : await dump(p);
    const sw = ver.startsWith('ERR') ? '' : await p.evaluate(() => navigator.serviceWorker.controller ? 'controlled' : 'not controlled');
    const ok = expect === undefined || String(expect) === ver;
    if (!ok) fails.push(`${SEQ}: ${label}: expected v${expect}, got ${ver}`);
    console.log(`${ok ? 'ok ' : 'BAD'} ${label.padEnd(30)} ${pathq.padEnd(28)} -> v${ver} (${sw}) | ${d.join(' , ')}`);
    await p.close();
  }
  const pub = async v => { await get('/__setver?v=' + v); console.log(`--- publish v${v}`); };
  const ready = async q => { const p = await ctx.newPage(); await p.goto(base + q); await p.evaluate(() => navigator.serviceWorker.ready); await sleep(2500); await p.close(); };
  if (SEQ === 'C') {           // only home-screen launches
    await pub(1); await launch('/soul-layers/', 'first visit', 1); await ready('/soul-layers/');
    await pub(2); await launch('/soul-layers/', 'launch 1', 1); await launch('/soul-layers/', 'launch 2', 2); await launch('/soul-layers/', 'launch 3', 2);
    await pub(3); await launch('/soul-layers/', 'launch 1', 2); await launch('/soul-layers/', 'launch 2', 3);
  } else if (SEQ === 'A') {    // one visit from a Facebook link, then home-screen launches
    await pub(1); await launch('/soul-layers/', 'first visit', 1); await ready('/soul-layers/');
    await pub(2); await launch('/soul-layers/?fbclid=abc', 'visit from a Facebook link', 1); await launch('/soul-layers/', 'launch', 2);
    await pub(3); await launch('/soul-layers/', 'launch 1', 2); await launch('/soul-layers/', 'launch 2', 3); await launch('/soul-layers/', 'launch 3', 3);
    await pub(4); await launch('/soul-layers/', 'launch 1', 3); await launch('/soul-layers/', 'launch 2', 4);
  } else if (SEQ === 'B') {    // always the same tagged link
    await pub(1); await launch('/soul-layers/?utm_source=wa', 'first visit with a tag', 1); await ready('/soul-layers/?utm_source=wa');
    await pub(2); await launch('/soul-layers/?utm_source=wa', 'same link 1', 1); await launch('/soul-layers/?utm_source=wa', 'same link 2', 2);
    await launch('/soul-layers/', 'without the tag', 2); await launch('/soul-layers/index.html?x=1', 'index.html with a tag', 2);
  } else if (SEQ === 'D') {    // someone who has the old worker and is already stuck, then the new sw.js is published
    await get('/__setsw?f=old'); console.log('--- site serves the OLD sw.js');
    await pub(1); await launch('/soul-layers/', 'first visit', 1); await ready('/soul-layers/');
    await pub(2); await launch('/soul-layers/?fbclid=abc', 'visit from a Facebook link'); await launch('/soul-layers/', 'launch');
    await pub(3); await launch('/soul-layers/', 'launch 1 (old worker)'); await launch('/soul-layers/', 'launch 2 (old worker)');
    await get('/__setsw?f=new'); console.log('--- site serves the NEW sw.js'); await pub(4);
    await launch('/soul-layers/', 'launch 1 after new sw.js', undefined, {wait: 4000}); await launch('/soul-layers/', 'launch 2 after new sw.js', 4); await launch('/soul-layers/', 'launch 3 after new sw.js', 4);
  } else if (SEQ === 'E') {    // offline after the first visit, with and without a tag
    await pub(1); await launch('/soul-layers/', 'first visit', 1); await ready('/soul-layers/');
    await ctx.setOffline(true); console.log('--- offline');
    await launch('/soul-layers/', 'offline launch', 1); await launch('/soul-layers/?fbclid=zzz', 'offline, tagged link', 1); await launch('/soul-layers/index.html', 'offline, index.html', 1);
    await ctx.setOffline(false);
  }
  await ctx.close();
  console.log(fails.length ? 'FAILS:\n' + fails.join('\n') : `SEQUENCE ${SEQ}: all as expected`);
  process.exit(fails.length ? 2 : 0);
})().catch(e => { console.error('ERR', e); process.exit(1); });
