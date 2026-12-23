#!/usr/bin/env node
const { args, open, fail, fs, path } = require('./common.cjs');
const o = args(`node shoot.cjs <page> <gl|gpu> <out folder> [states.json] [--only a,b] [--ready <js>] [--shot <js>] [--hash <text>] [--w 720 --h 720 --dpr 1] [--time 110] [--log]
       node shoot.cjs <page> <gl|gpu> <out folder> [states.json] --freeze 20[,50]      for a page without handles
Photographs the same moments of a page, so that two versions, or two paths, can be compared.
states.json: [{"name":"face","js":"x.S.view='face'","w":720,"h":720,"dpr":1,"frames":8}, ...]   js runs with x = window.__x. Without states: one picture, "page".
--shot  an expression (a promise is fine) that gives a data: URL. Without it window.__x.frame(frames) is used if it is there, else the browser's own photograph.
--freeze n[,ms]  the page gets a clock of its own and the same random numbers every time; it draws exactly n pictures, ms apart (50), and is photographed. Nothing in the page has to change.
         js in states.json then runs in the page itself, before the n pictures. --ready is needed only for a page that shows its canvas long before the first picture. The address is then plain (#webgl on the path gl); --hash text gives another one.
Without --freeze the page must stand still between the pictures: its own clock and its random numbers have to be handed to it (see references/testing.md).`);
(async () => {
  const [, mode, out, file] = o._; if (!/^gl|gpu$/.test(mode) || !out) throw new Error('usage: --help'); fs.mkdirSync(out, { recursive: true });
  let L = file ? JSON.parse(fs.readFileSync(file)) : [{ name: 'page' }]; if (o.only) L = L.filter(s => o.only.split(',').includes(s.name));
  const size = s => [s.w || o.w || 720, s.h || o.h || 720, s.dpr || o.dpr || 1].join(); let bad = 0;
  for (const k of new Set(L.map(size))) { const [w, h, dpr] = k.split(','), { b, p, errors, ms } = await open(o, mode, { w, h, dpr }); console.log(`${mode} ${w}x${h}@${dpr} ready ${await p.evaluate(() => String(window.__ready || ''))} in ${(ms / 1000).toFixed(1)} s`);
    for (const s of L.filter(s => size(s) === k)) { const t = Date.now(); if (s.js) await p.evaluate(js => { const x = window.__x; return (0, eval)('async x=>{' + js + '}')(x); }, s.js);
      if (o.freeze) { const [n, ms] = String(o.freeze === true ? 20 : o.freeze).split(',').map(Number); await p.waitForFunction('window.__live > 3', null, { timeout: 20000, polling: 50 }).catch(() => console.log('  the page does not draw all the time: is it still starting, or does it draw only when something changes?')); await p.evaluate(([n, ms]) => { window.__started = 1; return window.__tick(n, ms); }, [n, ms || 50]); await p.waitForTimeout(mode === 'gpu' ? 1500 : 300); const f = path.join(out, s.name + '.png'); await p.screenshot({ path: f }); console.log(' ', s.name, ((Date.now() - t) / 1000).toFixed(1) + ' s'); continue; }
      const d = await p.evaluate(async ([shot, n]) => shot ? await (0, eval)(shot) : window.__x && window.__x.frame ? await window.__x.frame(n) : null, [typeof o.shot === 'string' ? o.shot : null, s.frames || 8]);
      const f = path.join(out, s.name + '.png'); if (d) fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); else await p.screenshot({ path: f }); console.log(' ', s.name, ((Date.now() - t) / 1000).toFixed(1) + ' s'); }
    if (errors.length) { bad = 1; console.log('  errors of the page:', [...new Set(errors)].slice(0, 5).map(x => x.slice(0, 600)).join('\n    ')); } await b.close(); }
  process.exit(bad);
})().catch(fail);
