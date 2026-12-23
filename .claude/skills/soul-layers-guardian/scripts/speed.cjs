#!/usr/bin/env node
// Is the new version heavier? The same moment of three pages is drawn in turns: the approved version, a second copy of the approved version, and the new one.
// The second copy shows how much two identical versions differ by chance. Only a difference that is clearly bigger than that counts.
//   node speed.cjs approved.html new.html [views] [rounds]        views: all,body,opening,torus,far
// The time is the processor time of the browser's drawing process, so other work on the machine disturbs less. Still: do not measure beside other heavy work.
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process'), P = require('./page.cjs');
const HE = { all:'כל הרבדים', body:'הגוף מקרוב', opening:'המבט הפותח', torus:'שדה הטורוס', far:'מרחוק' }, med = a => { a = [...a].sort((x, y) => x - y); const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m-1] + a[m])/2; };

const WIDE = .15;      // when identical copies differ by more than this, the answer is "not measured" and not "the same"
// the processor time, in ms, of the drawing process of our own browser (Linux); elsewhere the clock
function meter(){
  let mine = []; try{ const rows = execFileSync('ps', ['-ww', '-eo', 'pid,ppid,args']).toString().split('\n').map(l => l.trim().split(/\s+/)), up = Object.fromEntries(rows.map(r => [r[0], r[1]])); mine = rows.filter(r => r.includes('--type=gpu-process')).map(r => r[0]).filter(p => { for(let q = p, i = 0; i < 8 && q > 1; i++, q = up[q]) if(+q === process.pid) return true; return false; }); }catch(e){}
  const read = () => mine.reduce((n, p) => { const s = fs.readFileSync(`/proc/${p}/stat`, 'utf8').replace(/.*\) /, '').split(' '); return n + (+s[11] + +s[12])*10; }, 0); try{ if(mine.length){ read(); return read; } }catch(e){} const clock = () => performance.now(); clock.wall = true; return clock;
}

async function run(a, b, { views = ['all', 'body', 'opening', 'torus'], rounds = 6, say = () => {} } = {}){
  const br = await P.launch(), p = await Promise.all([a, a, b].map(f => P.open(br, f, { w:300, h:234 }))), cpu = meter(), out = []; if(cpu.wall) say('speed: the drawing process was not found, so the clock is used; other work on this machine disturbs it');
  const one = async k => { const t = cpu(); await p[k].evaluate(() => { const s = __soul, g = s.R.getContext(); G.render(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); }); return cpu() - t; };
  for(const id of views){ const v = P.LOOKS.find(l => l.id === id); for(const x of p) await x.evaluate(v => G.look(v), v); for(let k = 0; k < 3; k++) await one(k); const t = [[], [], []]; let r = 0, res;
    // more rounds while the answer is not clear, up to three times as many
    for(let lap = 0; lap < 3; lap++){ for(let i = 0; i < rounds; i++, r++) for(let j = 0; j < 3; j++){ const k = (j + r) % 3; t[k].push(await one(k)); }
      const base = med([...t[0], ...t[1]]), chance = Math.abs(med(t[1])/med(t[0]) - 1), spread = med([...t[0], ...t[1]].map(x => Math.abs(x/base - 1))), x = med(t[2])/base, low = Math.min(...t[2])/Math.min(...t[0], ...t[1]), limit = Math.max(.06, 2.5*chance, 2*spread); res = { x, low, chance, limit, ms:[base, med(t[2])], rounds:r };
      if(limit <= WIDE && Math.abs(x - 1) < limit*.5 || (Math.abs(x - 1) > limit*1.5 && Math.abs(low - 1) > limit*.7)) break; }
    const slow = res.x > 1 + res.limit && res.low > 1 + res.limit*.5, fast = res.x < 1 - res.limit && res.low < 1 - res.limit*.5, by = Math.round(Math.abs(res.x - 1)*100);
    out.push({ he:`זמן הציור: ${HE[id] || id}`, a:Math.round(res.ms[0]), b:Math.round(res.ms[1]), unit:'ms', state:slow ? 'heavier' : res.limit > WIDE ? 'unchecked' : 'ok', fast, x:res.x, limit:res.limit, say:slow ? `כבד יותר בכ-${by}%` : res.limit > WIDE ? `המדידה לא מדויקת מספיק: שני עותקים זהים נבדלו עד ${Math.round(res.limit*100)}%. למדוד שוב כשהמחשב פנוי` : fast ? `קל יותר בכ-${by}%` : `אין הבדל שאפשר להוכיח (שני עותקים זהים נבדלים כאן עד ${Math.round(res.limit*100)}%)` }); say(`speed, ${id}: x${res.x.toFixed(2)} (limit ${(res.limit*100).toFixed(0)}%, ${res.rounds} rounds)`); }
  // the work of the processor in every frame, without any drawing
  const js = await (async () => { const t = [[], [], []]; for(let r = 0; r < 7; r++) for(let j = 0; j < 3; j++){ const k = (j + r) % 3; t[k].push(await p[k].evaluate(() => { const a = Date.now(); for(let i = 0; i < 150; i++) __step(16); return (Date.now() - a)/150; })); } return t; })();
  const base = med([...js[0], ...js[1]]), x = med(js[2])/base; out.push({ he:'עבודת המעבד בכל תמונה, בלי הציור', a:+base.toFixed(2), b:+med(js[2]).toFixed(2), unit:'ms', state:x > 1.3 && med(js[2]) - base > .3 ? 'heavier' : 'ok', x, say:x > 1.3 && med(js[2]) - base > .3 ? `כבד יותר בכ-${Math.round((x - 1)*100)}%` : 'אין הבדל שמשנה' });
  await br.close(); return out;
}
module.exports = { run };
if(require.main === module){ const [,, a, b, v, n] = process.argv; if(!a || !b){ console.log('node speed.cjs approved.html new.html [all,body,opening,torus] [rounds]'); process.exit(3); } const D = fs.mkdtempSync(path.join(os.tmpdir(), 'soul-speed-'));
  run(P.prepare(a, D + '/a.html'), P.prepare(b, D + '/b.html', a), { views:v ? v.split(',') : undefined, rounds:+n || undefined, say:console.log }).then(r => { for(const x of r) console.log(`${x.he}: ${x.a} ← ${x.b} ${x.unit}. ${x.say}`); process.exit(r.some(x => x.state === 'heavier') ? 2 : 0); }).catch(e => { console.log(e.message.slice(0, 600)); process.exit(3); }); }
