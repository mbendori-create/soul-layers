#!/usr/bin/env node
const { playwright, FLAGS, url, args, open, fail, ONLY } = require('./common.cjs'), crypto = require('crypto');
const o = args(`node crash.cjs <page> <gl|gpu> [--times 1] [--set <js>] [--keeps <js>] [--moves <js>] [--ready <js>] [--hash <text>] [--early 0,150,500,1200] [--time 180]
Run it on the old page first: there it has to say BAD, otherwise it proves nothing about the new one.
Kills the graphics process of its own test browser, as a real device does when the graphics card stops. The page has to start again by itself.
--set    js that chooses something before the crash      --keeps  an expression that must be the same after it, e.g. "document.querySelector('#speed').value"
--moves  an expression whose value changes with every picture. Without it the photograph of the canvas itself has to change. A clock proves nothing: it often goes on running on a dead picture.
--times  how often to do it. With 2 the browser refuses all graphics for about two minutes after the second crash, so the page has to go on trying: give it --time 500.
--early  instead of all this: opens the page once for each number and kills the process that many milliseconds after opening, while the page is still starting. It has to end with a moving picture.
A pretended loss (device.destroy(), loseContext()) is not enough: three.js stays silent on the first (reason "destroyed"), and a real one also breaks things that are under way.`);
(async () => {
  const killOwn = () => { const ps = require('child_process').execSync('ps -eo pid,ppid,args', { maxBuffer: 1e8 }).toString().split('\n').map(l => l.trim().match(/^(\d+)\s+(\d+)\s+(.*)/)).filter(Boolean), mine = new Set([process.pid]); for (let k = 0; k < 8; k++) for (const [, i, pp] of ps) if (mine.has(+pp)) mine.add(+i);
    const g = ps.filter(([, i, , c]) => mine.has(+i) && /--type=gpu-process/.test(c)); for (const x of g) process.kill(+x[1], 'SIGKILL'); return g.length; };
  if (o.early !== undefined) { let bad = 0; for (const ms of String(o.early === true ? '0,150,500,1200' : o.early).split(',').map(Number)) { const b = await playwright.chromium.launch({ args: FLAGS[o._[1]] }), p = await b.newPage({ viewport: { width: 360, height: 300 } }); await p.goto(url(o._[0], o.hash === undefined ? (o._[1] === 'gl' ? 'dbg-webgl' : 'dbg') : o.hash === true ? '' : o.hash), { waitUntil: 'commit' });
      await new Promise(r => setTimeout(r, ms)); const n = killOwn(), t = Date.now(), seen = new Set(); while (seen.size < 3 && Date.now() - t < 60000) { const e = (await p.evaluateHandle(() => [...document.querySelectorAll('canvas')].filter(c => c.clientWidth).sort((a, b) => b.clientWidth - a.clientWidth)[0])).asElement(); if (e) await e.screenshot({ timeout: 20000, style: ONLY }).then(s => seen.add(crypto.createHash('md5').update(s).digest('hex')), () => {}); await new Promise(r => setTimeout(r, 200)); }
      const ok = n > 0 && seen.size > 2; if (!ok) bad = 1; console.log(ok ? 'ok  ' : 'BAD ', `killed ${ms} ms after opening`, n ? '' : '(no graphics process yet)', ok ? `moves after ${((Date.now() - t) / 1000).toFixed(1)} s` : 'no moving picture: "' + (await p.evaluate('document.body.innerText')).replace(/\s+/g, ' ').slice(0, 120) + '"'); await b.close(); } process.exit(bad); }
  const mode = o._[1], { b, p } = await open({ w: 360, h: 300, ...o }, mode), val = e => p.evaluate(e), wait = ms => new Promise(r => setTimeout(r, ms)), handles = await val('!!window.__ready'), limit = +(o.time || 180) * 1000;
  // the photograph of the largest canvas. An empty or frozen one gives the same answer again and again
  const look = async () => { const c = await p.evaluateHandle(() => [...document.querySelectorAll('canvas')].sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0]), e = c.asElement(); if (!e) return 'no canvas'; try { const s = await e.screenshot({ timeout: 20000, style: ONLY }); return s.length + ':' + crypto.createHash('md5').update(s).digest('hex'); } catch (_) { return 'no picture'; } };
  const state = () => o.moves ? val(o.moves) : look(), moves = async ms => { const t = Date.now(), a = await state(); while (Date.now() - t < ms) { await wait(400); if (a !== await state()) return true; } return false; };
  let bad = false; const say = (ok, ...t) => { console.log(ok ? 'ok  ' : 'BAD ', ...t); if (!ok) bad = true; }; if (!await moves(60000)) throw new Error('the page does not move even before the crash: choose --ready and --moves so that it does');
  if (o.set) await val('(x=>{' + o.set + '})(window.__x)'); const keep = o.keeps ? JSON.stringify(await val(o.keeps)) : null;
  for (let n = 1; n <= +(o.times || 1) && !bad; n++) { const t0 = Date.now(), sec = () => ((Date.now() - t0) / 1000).toFixed(1) + ' s'; if (handles) await val('window.__ready=null;0');
    if (!killOwn()) throw new Error('the graphics process was not found'); console.log('graphics process killed', o.times ? n : '');
    if (handles) { const back = await p.waitForFunction('window.__ready', null, { timeout: limit * .7, polling: 100 }).then(() => true, () => false); say(back, 'started again by itself', sec(), back ? await val('String(window.__ready)') : '(the page sets window.__ready again after every start)'); if (!back) break; } else await wait(2500);
    say(await moves(handles ? Math.min(90000, limit * .25) : limit * .8), 'moves again', sec()); if (keep !== null) say(JSON.stringify(await val(o.keeps)) === keep, 'keeps what was chosen', keep); }
  await b.close().catch(() => {}); process.exit(bad ? 1 : 0);
})().catch(fail);
