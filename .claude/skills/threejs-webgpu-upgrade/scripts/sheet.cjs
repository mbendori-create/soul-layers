#!/usr/bin/env node
const { playwright, args, fail, fs, path } = require('./common.cjs');
const o = args(`node sheet.cjs <out.png> <before folder> <after folder> "<name>|<title>|<what changed>" ... [--before "Today"] [--after "New"] [--rtl] [--font file.woff2]
A before/after sheet for a person: two pictures side by side, with a title and one line each. Hebrew and Arabic: --rtl ("before" then stands on the right).`);
(async () => {
  const [out, A, B, ...N] = o._, im = (d, n) => 'data:image/png;base64,' + fs.readFileSync(path.join(d, n + '.png')).toString('base64'), esc = s => (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const b = await playwright.chromium.launch(), p = await b.newPage({ viewport: { width: 1040, height: 600 }, deviceScaleFactor: 2 }), font = typeof o.font === 'string' ? `@font-face{font-family:A;src:url(data:font/woff2;base64,${fs.readFileSync(o.font).toString('base64')})}` : '';
  await p.setContent(`<!doctype html><style>${font}body{margin:0;background:#0b0e1c;color:#f3f0e8;font:19px/1.4 A,"Noto Sans Hebrew",Assistant,"DejaVu Sans",Arial,sans-serif;direction:${o.rtl ? 'rtl' : 'ltr'};padding:20px;width:1000px}.h,.p{display:grid;grid-template-columns:1fr 1fr;gap:12px}.h b{font-size:23px;text-align:center}.h b+b{color:#f0c14f}h2{font-size:22px;margin:16px 0 0}p{margin:0 0 8px;color:#c9c8dc}img{width:100%;display:block;border-radius:10px}.p img+img{outline:2px solid #f0c14f}</style><div class=h><b>${esc(o.before || (o.rtl ? 'היום' : 'Today'))}</b><b>${esc(o.after || (o.rtl ? 'חדש' : 'New'))}</b></div>` +
    N.map(x => { const [n, t, w] = x.split('|'); return `<h2>${esc(t || n)}</h2><p>${esc(w)}</p><div class=p><img src="${im(A, n)}"><img src="${im(B, n)}"></div>`; }).join(''));
  await p.waitForTimeout(400); await (await p.$('body')).screenshot({ path: out }); await b.close(); console.log(out);
})().catch(fail);
