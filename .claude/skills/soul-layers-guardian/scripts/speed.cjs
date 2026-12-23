#!/usr/bin/env node
// Is the new version heavier? The same moment of three pages is drawn in turns: the approved version, a second copy of the approved version, and the new one.
// The second copy shows how much two identical versions differ by chance. Only a difference that is clearly bigger than that counts.
//   node speed.cjs approved.html new.html [views] [rounds]        views: opening,together,body,torus, or any other full picture of page.cjs
// The time is the processor time of the browser's drawing process, so other work on the machine disturbs less. Still: do not measure beside other heavy work.
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process'), P = require('./page.cjs');
const HE = { opening:'המבט שבו המודל נפתח', together:'"הכל ביחד"', all:'בין רבדי הנשמה', near:'קרוב לדמות', body:'הגוף מקרוב', torus:'שדה הטורוס' }, med = a => { a = [...a].sort((x, y) => x - y); const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m-1] + a[m])/2; };
const FINE = .07, WIDE = .15, LEAST = .06;      // measure until the doubt is below FINE; a doubt above WIDE means "not measured"; a difference below LEAST is not worth a word

// The processor time, in ms, of the drawing process of our own browser (Linux); elsewhere the clock. The process is kept on one core: its threads then do not slow each other down, and the times are a third steadier.
function meter(){
  let mine = []; try{ const rows = execFileSync('ps', ['-ww', '-eo', 'pid,ppid,args']).toString().split('\n').map(l => l.trim().split(/\s+/)), up = Object.fromEntries(rows.map(r => [r[0], r[1]])); mine = rows.filter(r => r.includes('--type=gpu-process')).map(r => r[0]).filter(p => { for(let q = p, i = 0; i < 8 && q > 1; i++, q = up[q]) if(+q === process.pid) return true; return false; }); }catch(e){}
  const n = os.cpus().length; if(n > 1) for(const p of mine) try{ execFileSync('taskset', ['-acp', String(n - 1), p], { stdio:'ignore' }); }catch(e){}
  const threads = p => fs.readdirSync(`/proc/${p}/task`).reduce((m, t) => { try{ return m + +fs.readFileSync(`/proc/${p}/task/${t}/schedstat`, 'utf8').split(' ')[0]; }catch(e){ return m; } }, 0), read = () => mine.reduce((m, p) => m + threads(p), 0)/1e6; try{ if(mine.length && read() > 0) return read; }catch(e){} const clock = () => performance.now(); clock.wall = true; return clock;
}
// the ratio in every round (three pictures drawn one right after the other, so a slower minute of the machine cancels out), then their mean without the outermost eighth on each side, and the doubt of that mean
function mean(L){ const s = [...L].sort((a, b) => a - b), n = s.length, c = n >> 3, core = s.slice(c, n - c), avg = a => a.reduce((x, y) => x + y, 0)/a.length, w = s.map(x => Math.min(Math.max(x, s[c]), s[n-c-1])), m = avg(w), sd = Math.sqrt(w.reduce((a, x) => a + (x - m)**2, 0)/(n - 1)); return { x:Math.exp(avg(core)), doubt:2.8*sd/((1 - 2*c/n)*Math.sqrt(n)) }; }

async function run(a, b, { views = ['opening', 'together', 'body', 'torus'], rounds = 8, say = () => {} } = {}){
  const br = await P.launch(), p = await Promise.all([a, a, b].map(f => P.open(br, f, { w:300, h:234 }))), cpu = meter(), out = []; if(cpu.wall) say('speed: the drawing process was not found, so the clock is used; other work on this machine disturbs it');
  const one = async k => { const t = cpu(); await p[k].evaluate(() => { const s = __soul, g = s.R.getContext(); G.render(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); }); return cpu() - t; };
  const ORDER = [[0, 1, 2], [2, 1, 0], [1, 2, 0], [0, 2, 1], [2, 0, 1], [1, 0, 2]];
  for(const id of views){ const v = P.LOOKS.find(l => l.id === id); for(const x of p) await x.evaluate(v => G.look(v), v); for(let k = 0; k < 3; k++){ await one(k); await one(k); } const t = [[], [], []], ratio = (from = 0) => mean(t[2].map((c, i) => Math.log(2*c/(t[0][i] + t[1][i]))).slice(from)); let r = 0, n, same, again = 0;
    // until the answer is clear, up to four times the first number of rounds. A difference that shows is measured once more: it counts only when the new rounds alone show it too
    do { for(const k of ORDER[r % 6]) t[k].push(await one(k)); r++; if(r < rounds) continue; if(again && r < again + rounds) continue; n = ratio(); same = mean(t[1].map((c, i) => Math.log(c/t[0][i])));
      if(!again && Math.abs(n.x - 1) > Math.max(LEAST, n.doubt)) again = r; } while(r < rounds || (again ? r < again + rounds : r < rounds*4 && n.doubt > FINE));
    const fresh = again ? ratio(again).x - 1 : 0, sure = again && Math.sign(fresh) === Math.sign(n.x - 1) && Math.abs(fresh) > Math.max(LEAST, Math.abs(n.x - 1))/2;
    const base = med([...t[0], ...t[1]]), odd = Math.abs(same.x - 1) > Math.max(LEAST, 1.4*same.doubt), slow = sure && n.x - 1 > Math.max(LEAST, n.doubt), vague = !slow && (odd || n.doubt > WIDE), fast = !vague && sure && 1 - n.x > Math.max(LEAST, n.doubt), by = Math.round(Math.abs(n.x - 1)*100), pm = Math.max(1, Math.round(n.doubt*100));
    out.push({ he:`זמן הציור: ${HE[id] || id}`, a:Math.round(base), b:Math.round(med(t[2])), unit:'ms', state:slow ? 'heavier' : vague ? 'unchecked' : 'ok', fast, x:n.x, doubt:n.doubt, control:same.x, rounds:r, say:slow ? `כבד יותר בכ-${by}%` : vague ? `המדידה לא מדויקת מספיק: ${odd ? `שני עותקים זהים נבדלו ב-${Math.round(Math.abs(same.x - 1)*100)}%` : `אי אפשר לראות הבדל קטן מ-${pm}%`}. למדוד שוב כשהמחשב פנוי` : fast ? `קל יותר בכ-${by}%` : `אין הבדל שאפשר להוכיח (הבדל של יותר מ-${Math.max(pm, Math.round(LEAST*100))}% היה נראה)` }); say(`speed, ${id}: x${n.x.toFixed(3)} ± ${(n.doubt*100).toFixed(0)}%, two identical copies x${same.x.toFixed(3)} ± ${(same.doubt*100).toFixed(0)}% (${r} rounds)`); }
  // the work of the processor in every frame, without any drawing
  const js = await (async () => { const t = [[], [], []]; for(let r = 0; r < 7; r++) for(let j = 0; j < 3; j++){ const k = (j + r) % 3; t[k].push(await p[k].evaluate(() => { const a = Date.now(); for(let i = 0; i < 150; i++) __step(16); return (Date.now() - a)/150; })); } return t; })();
  const base = med([...js[0], ...js[1]]), x = med(js[2])/base; out.push({ he:'עבודת המעבד בכל תמונה, בלי הציור', a:+base.toFixed(2), b:+med(js[2]).toFixed(2), unit:'ms', state:x > 1.3 && med(js[2]) - base > .3 ? 'heavier' : 'ok', x, say:x > 1.3 && med(js[2]) - base > .3 ? `כבד יותר בכ-${Math.round((x - 1)*100)}%` : 'אין הבדל שמשנה' });
  await br.close(); return out;
}
module.exports = { run, meter, med };
if(require.main === module){ const [,, a, b, v, n] = process.argv; if(!a || !b){ console.log('node speed.cjs approved.html new.html [opening,together,body,torus] [rounds]'); process.exit(3); } const D = fs.mkdtempSync(path.join(os.tmpdir(), 'soul-speed-'));
  run(P.prepare(a, D + '/a.html'), P.prepare(b, D + '/b.html', a), { views:v ? v.split(',') : undefined, rounds:+n || undefined, say:console.log }).then(r => { for(const x of r) console.log(`${x.he}: ${x.a} ← ${x.b} ${x.unit}. ${x.say}`); process.exit(r.some(x => x.state === 'heavier') ? 2 : 0); }).catch(e => { console.log(e.message.slice(0, 600)); process.exit(3); }); }
