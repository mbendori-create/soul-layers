#!/usr/bin/env node
const { playwright, args, FLAGS, url, fail, ONLY } = require('./common.cjs'), crypto = require('crypto');
const o = args(`node visit.cjs <page> [--click "#button"] [--only webgpu,none] [--wait 60] [--w 720 --h 720] [--time 300]
Opens the page as a visitor does: a plain address, no connection, without test handles. Every case has to end with a moving picture; only "nothing at all" has to end with words on the screen.
  webgpu           a browser with WebGPU                    no-webgpu   a browser without it
  no-adapter       WebGPU is there but gives no card        no-device   ... or the card refuses
  breaks-later     WebGPU fails while the shaders are made  none        neither WebGPU nor WebGL2
  late             graphics are refused for the first 6 seconds after a crash, as browsers do after two crashes in a row
--click  a button to press in every case: reports whether the picture still moves after one and after two presses.`);
const NO = 'delete Navigator.prototype.gpu;', GC = f => `const o=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl|webgpu/.test(t)&&(${f})?null:o.call(this,t,...a)};`;
const CASES = { webgpu: ['gpu', ''], 'no-webgpu': ['gl', NO], 'no-adapter': ['gpu', 'GPU.prototype.requestAdapter=async()=>null'], 'no-device': ['gpu', 'GPUAdapter.prototype.requestDevice=async()=>{throw new Error("no device")}'],
  'breaks-later': ['gpu', 'GPUDevice.prototype.createShaderModule=function(){throw new Error("broken driver")}'], late: ['gl', NO + 'const t0=Date.now();' + GC('Date.now()-t0<6000')], none: ['gl', NO + GC('true')] };
(async () => { let bad = 0, missed = 0; for (const [name, [mode, init]] of Object.entries(CASES)) { if (o.only && !String(o.only).split(',').includes(name)) continue;
  const b = await playwright.chromium.launch({ args: FLAGS[mode] }), c = await b.newContext({ viewport: { width: +(o.w || 720), height: +(o.h || 720) }, offline: true }), p = await c.newPage(), out = new Set(), err = new Set(), wait = ms => new Promise(r => setTimeout(r, ms));
  p.on('request', r => { if (/^(https?|wss?):/.test(r.url())) out.add(r.url()); }); p.on('pageerror', e => err.add(e.message.slice(0, 160))); if (init) await p.addInitScript(init); await p.goto(url(o._[0]));
  const look = async () => { const e = (await p.evaluateHandle(() => [...document.querySelectorAll('canvas')].filter(c => c.clientWidth).sort((a, b) => b.clientWidth - a.clientWidth)[0])).asElement(); if (!e) return ''; try { return crypto.createHash('md5').update(await e.screenshot({ timeout: 40000, style: ONLY })).digest('hex'); } catch (_) { missed++; return ''; } };
  const moves = async ms => { const t = Date.now(), seen = new Set(); while (Date.now() - t < ms) { const h = await look(); if (h) seen.add(h); if (seen.size > 2) return true; await wait(300); } return false; };       // several different pictures: a message that changes once is not a moving model
  missed = 0; const t0 = Date.now(), m = await moves((name === 'none' ? 9 : +(o.wait || 60)) * 1000), text = (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').trim(), ok = name === 'none' ? !m && text.length > 0 : m; let more = '';
  if (o.click && ok && name !== 'none') { for (const k of ['once', 'twice']) { await p.click(o.click); await wait(500); more += ` pressed ${k}: ${await moves(+(o.wait || 60) * 500) ? 'moves' : 'still'}`; } }
  if (!ok || out.size) bad = 1; console.log(ok ? 'ok  ' : 'BAD ', name.padEnd(13), ((Date.now() - t0) / 1000).toFixed(1).padStart(5) + ' s', m ? 'a moving picture' : `${missed ? 'too slow to be photographed ' + missed + ' times, look at it yourself' : 'no moving picture'}, the page says: "${text.slice(0, 160)}"`, more, out.size ? ' FETCHED FROM OUTSIDE: ' + [...out].slice(0, 3).join(' ') : '', err.size ? ' errors: ' + [...err].slice(0, 2).join(' | ') : ''); await b.close(); }
  process.exit(bad); })().catch(fail);
