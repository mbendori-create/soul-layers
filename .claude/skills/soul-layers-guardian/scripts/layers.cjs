#!/usr/bin/env node
// Where does the drawing time go? What every group of layers costs, found by hiding it. Use it before making anything faster: work on what costs most, and leave the rest alone.
//   node layers.cjs [page.html] [views]        default: the live site (origin/main) and the views all,opening,body
// The numbers are from drawing without a graphics card: good for comparing layers with each other, not for guessing the speed on a device.
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process'), P = require('./page.cjs');
(async () => {
  const D = fs.mkdtempSync(path.join(os.tmpdir(), 'soul-layers-')); let [,, f, views = 'all,opening,body'] = process.argv; if(!f || f === '-'){ f = path.join(D, 'live.html'); fs.writeFileSync(f, execFileSync('git', ['show', 'origin/main:index.html'], { maxBuffer:1 << 28 })); }
  const b = await P.launch(), p = await P.open(b, P.prepare(f, D + '/p.html'), { w:300, h:234 });
  for(const id of views.split(',')){ const v = P.LOOKS.find(l => l.id === id); if(!v){ console.log('no such view: ' + id + '. The views: ' + P.LOOKS.map(l => l.id).join(', ')); continue; }
    const r = await p.evaluate(v => { G.look(v); const s = __soul, g = s.R.getContext(), px = new Uint8Array(4), wait = () => g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px), draw = () => { s.R.setClearColor(0x050820, 1); G.draw(s.scene, s.cam); wait(); }, cost = n => { let m = 1e9; for(let i = 0; i < n; i++){ const a = Date.now(); draw(); m = Math.min(m, Date.now() - a); } return m; };
      cost(2); const all = cost(4), env = new Set(s.shells.filter(h => h.env).map(h => h.env.mesh)), wall = new Set(s.shells.map(h => h.mesh)), K = Object.fromEntries(Object.entries(G.PART).filter(([k]) => !['walls', 'blessing'].includes(k)).map(([k, f]) => [k, f()]));
      const HE = { torus:'שדה הטורוס', vortex:'הוורטקס', egg:'המזרקה של ביצת הזהב', figure:'הדמות וההילה', meridians:'המרידיאנים', crowns:'הכתרים', creator:'אורות הבורא' }, name = c => wall.has(c) ? 'המעטפות (צורת ביצה)' : env.has(c) ? 'הגופים שבתוך המעטפות (צורת אדם)' : HE[Object.keys(K).find(k => K[k].includes(c))] || (c.renderOrder === -100 ? 'הרקע' : 'שאר החלקים');
      const M = {}; for(const c of s.scene.children) if(c.visible && !c.isCamera && !c.isLight) (M[name(c)] = M[name(c)] || []).push(c);
      const L = Object.entries(M).map(([k, l]) => { l.forEach(c => { c.visible = false; }); const c = all - cost(3); l.forEach(x => { x.visible = true; }); return [k, l.length, c]; }).sort((a, b) => b[2] - a[2]); draw(); const i = s.R.info.render; return { all, L, calls:i.calls, tri:i.triangles, pt:i.points }; }, v);
    console.log(`\n${v.he}: ${r.all} ms, ${r.calls} ציורים, ${r.tri.toLocaleString('en-US')} משולשים, ${r.pt.toLocaleString('en-US')} נקודות`); for(const [k, n, c] of r.L) if(c > r.all*.01) console.log(`  ${String(Math.round(100*c/r.all)).padStart(3)}%  ${k} (${n})`); }
  process.exit(0);
})().catch(e => { console.log(e.message.slice(0, 500)); process.exit(3); });
