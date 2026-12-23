#!/usr/bin/env node
// Where does the drawing time go? What every layer costs: each is drawn alone, and the empty picture is taken off. Use it before making anything faster: work on what costs most, and leave the rest alone.
//   node layers.cjs [page.html] [views]        default: the live site (origin/main) and the views opening,together,body
// A different layer is the heavy one in every view, so ask first which view feels heavy. together = the button "הכל ביחד".
// The numbers are from drawing without a graphics card: good for comparing layers with each other, not for guessing the speed on a device.
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process'), P = require('./page.cjs'), { meter, med } = require('./speed.cjs');
const W = 1000, H = 780, ROUNDS = 5;      // in a small window the points weigh too much against the pixels, and the shares come out wrong
(async () => {
  const D = fs.mkdtempSync(path.join(os.tmpdir(), 'soul-layers-')); let [,, f, views = 'opening,together,body'] = process.argv; if(!f || f === '-'){ f = path.join(D, 'live.html'); fs.writeFileSync(f, execFileSync('git', ['show', 'origin/main:index.html'], { maxBuffer:1 << 28 })); }
  if(!fs.existsSync(f)){ console.log('no such file: ' + f); process.exit(3); } const bad = views.split(',').filter(id => !P.LOOKS.some(l => l.id === id)); if(bad.length){ console.log('no such view: ' + bad.join(', ') + '. The views: ' + P.LOOKS.map(l => l.id).join(', ')); process.exit(3); }
  const b = await P.launch(), p = await P.open(b, P.prepare(f, D + '/p.html'), { w:W, h:H }), cpu = meter();
  for(const id of views.split(',')){ const v = P.LOOKS.find(l => l.id === id);
    const info = await p.evaluate(v => { G.look(v); const s = __soul, K = {}, add = (k, o) => { if(o && o.visible) (K[k] = K[k] || []).push(o); }, seen = new Set(), N = { torus:'שדה הטורוס', vortex:'הוורטקס', egg:'המזרקה של ביצת הזהב', figure:'הדמות וההילה שסביבה', meridians:'המרידיאנים', crowns:'הכתרים', creator:'אורות הבורא' };
      for(const h of s.shells) for(const [o, k] of [[h.mesh, 'מעטפות'], [h.env && h.env.mesh, 'גופים']]) if(o){ add(`${h.t.name}: ${k}`, o); seen.add(o); }
      for(const k in N) for(const o of G.PART[k]()) if(o && !seen.has(o)){ add(N[k], o); seen.add(o); } for(const o of s.scene.children) if(!seen.has(o) && !o.isCamera && !o.isLight) add(o.renderOrder === -100 ? 'הרקע' : 'שאר החלקים', o);
      // one group alone, everything (*) or nothing (-)
      window.one = k => { const V = s.scene.children.map(c => [c, c.visible]), g = s.R.getContext(); if(k !== '*') for(const [c] of V) if(!c.isCamera && !c.isLight) c.visible = k !== '-' && K[k].includes(c); s.R.setClearColor(0x050820, 1); G.draw(s.scene, s.cam); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); for(const [c, w] of V) c.visible = w; const i = s.R.info.render; return { tri:i.triangles, calls:i.calls, pt:i.points }; };
      return { n:Object.fromEntries(Object.entries(K).map(([k, l]) => [k, l.length])), walls:s.shells.length, bodies:s.shells.filter(h => h.env).length }; }, v);
    const ks = ['*', '-', ...Object.keys(info.n)], t = Object.fromEntries(ks.map(k => [k, []])); let big; for(const k of ks) await p.evaluate(k => one(k), k);
    for(let r = 0; r < ROUNDS; r++) for(const k of r % 2 ? [...ks].reverse() : ks){ const a = cpu(), i = await p.evaluate(k => one(k), k); t[k].push(cpu() - a); if(k === '*') big = i; }
    const none = med(t['-']), all = med(t['*']) - none, L = Object.keys(info.n).map(k => [k, info.n[k], (med(t[k]) - none)/all]).sort((x, y) => y[2] - x[2]), sum = re => L.filter(l => re.test(l[0])).reduce((a, l) => a + l[2], 0), cnt = re => L.filter(l => re.test(l[0])).reduce((a, l) => a + l[1], 0), pc = x => String(Math.round(100*x)).padStart(3) + '%', parts = L.reduce((a, l) => a + l[2], 0);
    console.log(`\n${v.he} (${id}), ${W}×${H}: ${big.calls} ציורים, ${big.tri.toLocaleString('en-US')} משולשים, ${big.pt.toLocaleString('en-US')} נקודות`);
    console.log(`  ${pc(sum(/מעטפות/))}  כל המעטפות (${cnt(/מעטפות/)} מתוך ${info.walls} נראות מכאן)\n  ${pc(sum(/גופים/))}  כל הגופים שבתוכן (${cnt(/גופים/)} מתוך ${info.bodies})\n  ${pc(parts - sum(/מעטפות|גופים/))}  כל השאר\n  מהן:`); for(const [k, n, c] of L) if(c > .02) console.log(`  ${pc(c)}  ${k} (${n})`);
    if(Math.abs(parts - 1) > .15) console.log(`  החלקים מסתכמים ל-${Math.round(parts*100)}% ולא ל-100%: המדידה הופרעה, להריץ שוב כשהמחשב פנוי`); }
  await b.close(); process.exit(0);
})().catch(e => { console.log(e.message.slice(0, 500)); process.exit(3); });
