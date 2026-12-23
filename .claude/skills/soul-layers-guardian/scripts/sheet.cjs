// One picture that can be sent to the user as it is: before and after side by side, or several strengths of the same change.
//
//   node sheet.cjs --view body --out tones.jpg approved.html v1.html v2.html v3.html     the same moment in up to five built files, to choose how strong "a little" is
//   --view   a part and the number of its view (figure:0 = the face, walls, vortex:2 ...) or one of the full pictures (body, all, opening ...). More than one: figure:0,body
//   --names "היום,עדין,בינוני,חזק"   what is written under them (default: the names of the files)
const fs = require('fs'), os = require('os'), path = require('path'), P = require('./page.cjs');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));

// rows: [{ he, tag, color, pics:[address of a picture] }]; the first picture stands on the right, as Hebrew is read
async function sheet(browser, cols, rows, out){
  const c = await browser.newContext({ viewport:{ width:cols.length > 2 ? 1300 : 980, height:600 }, deviceScaleFactor:cols.length > 3 ? 1.4 : 1.6 }), p = await c.newPage();
  await p.setContent(`<!DOCTYPE html><html lang="he" dir="rtl"><meta charset="utf-8"><style>body{margin:0;padding:18px;background:#070b20;color:#eef1ff;font:17px/1.5 "Assistant","Segoe UI",Arial,"DejaVu Sans",sans-serif}h2{font-size:18px;margin:16px 0 6px}h2:first-child{margin-top:0}h2 b{font-size:14px;padding:1px 10px;border:1px solid;border-radius:20px;margin-inline-start:8px;color:#7fc4ff}.r{display:grid;grid-template-columns:repeat(${cols.length},1fr);gap:10px}figure{margin:0}img{width:100%;display:block;border-radius:6px;background:#000}figcaption{text-align:center;padding:3px 0;color:#c4cbec}</style>${rows.map(r => `<h2>${esc(r.he)}${r.tag ? `<b${r.color ? ` style="color:${r.color}"` : ''}>${esc(r.tag)}</b>` : ''}</h2><div class="r">${r.pics.map((u, i) => `<figure><img src="${u}"><figcaption><bdi>${esc(cols[i])}</bdi></figcaption></figure>`).join('')}</div>`).join('')}`);
  await p.evaluate(() => Promise.all([...document.images].map(i => i.decode()))); await p.screenshot({ path:out, type:'jpeg', quality:88, fullPage:true }); await c.close(); return out;
}
module.exports = sheet;

if(require.main === module) (async () => {
  const o = {}, files = []; for(let L = process.argv.slice(2), i = 0; i < L.length; i++) if(/^--(view|out|names)$/.test(L[i])) o[L[i].slice(2)] = L[++i]; else files.push(L[i]);
  const bad = !files.length || files.length > 5 ? 'give one to five built files' : files.find(f => !fs.existsSync(f)) ? 'no such file: ' + files.find(f => !fs.existsSync(f)) : '';
  const views = String(o.view || 'body').split(',').map(k => { const l = P.LOOKS.find(v => v.id === k), [part, n] = k.split(':'), q = P.PARTS.find(x => x.part === part), v = !l && q && q.views[+n || 0]; return l ? { he:l.he, v:l } : v ? { he:q.he + ', ' + v.he, v, part } : { bad:k }; }), no = views.find(v => v.bad);
  if(bad || no){ console.log(bad || `there is no view ${no.bad}. Parts: ${P.PARTS.map(q => q.part + (q.views.length > 1 ? `:0-${q.views.length - 1}` : '')).join(', ')}. Full pictures: ${P.LOOKS.map(v => v.id).join(', ')}`); process.exit(3); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'soul-sheet-')), browser = await P.launch(), names = o.names ? o.names.split(',') : files.map(f => path.basename(f)), rows = views.map(v => ({ he:v.he, pics:[] }));
  for(const [i, f] of files.entries()){ const p = await P.open(browser, P.prepare(f, path.join(dir, i + '.html'), i ? files[0] : undefined)); await p.evaluate(() => __soul.R.setPixelRatio(2));
    for(const [k, w] of views.entries()) rows[k].pics.push(await p.evaluate(([v, part]) => { G.look(v); if(part) G.part(part, v.over); else G.url(); return G.canvas.toDataURL('image/jpeg', .92); }, [w.v, w.part ?? null])); await p.context().close(); }
  const out = path.resolve(o.out || 'sheet.jpg'); await sheet(browser, files.map((f, i) => names[i] || path.basename(f)), rows, out); await browser.close(); fs.rmSync(dir, { recursive:true, force:true }); console.log(out);
})().catch(e => { console.log(String(e.stack || e).slice(0, 600)); process.exit(3); });
