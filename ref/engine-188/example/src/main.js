// The example: the same picture on "the engine of 2022" (exactly as on the site today) and on three.js 188 with what it makes possible
import * as T from 'three/webgpu';
import { build, apply, lod, lightBlend } from './base.js'; import { bakeBody } from './body3d.js'; import { addFigure188 } from './figure188.js'; import { addEggGrains, addMeridianGrains, EGG_N, MER_N } from './grains188.js'; import { addGlow } from './glow188.js';
import { ST, BRIGHT, unpack } from '../gen/data.js';
T.ColorManagement.enabled = false;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x-a)/(b-a)); return x*x*(3-2*x); };
const TOUCH = matchMedia('(pointer:coarse)').matches, DPR0 = Math.min(2, window.devicePixelRatio || 1), dbg = /dbg/.test(location.hash);
const VIEWS = {body:{th:.35, ph:1.5, d:2.6, ty:0}, face:{th:.35, ph:1.5, d:.62, ty:.74}, hand:{th:.35, ph:1.45, d:.62, ty:-.13, tx:-.29}, egg:{th:.4, ph:1.4, d:5.2, ty:0}, star:{th:.4, ph:.03, d:24, ty:0, torus:1}, torus:{th:.4, ph:1.4, d:30, ty:0, torus:1}};
const S = {ver:(location.hash.match(/v=(\w+)/)||[])[1] || '188', light:true, egg:true, mer:true, glow:!TOUCH, fmode:1, torus:false, both:false, noflow:false, bright:false, spin:true, split:.5}; for(const k of ['light','egg','mer','glow']) if(new RegExp('no'+k).test(location.hash)) S[k] = false;
const O = {...VIEWS.egg, d:7.5, tth:VIEWS.body.th, tph:VIEWS.body.ph, td:VIEWS.body.d, tty:0, tx:0, ttx:0}, SM = {fl:1, glow:0, tor:0, dn:0, pulse:0, dpr:DPR0};
let R, scene, cam, X, grains, glow, cv, base, alive = false, tm = 4.95, lt = 4.95, last = 0, touched = -9, clock = 0, busy = false, gen = 0, tries = 0, timer = 0, lostAt = -1e9, onlyGL = /webgl/.test(location.hash);
const say = t => { $('#load b').textContent = t; };
const tick = () => new Promise(r => setTimeout(r, 20));

// starting, and starting again after the graphics card stopped. After two crashes in a row a browser refuses all graphics for about two minutes, so a failed start is tried again with longer pauses
async function start(){ clearTimeout(timer); timer = 0; const mine = gen+1; try { await boot(onlyGL); } catch(e){ if(gen !== mine) return; console.error(e); if(!onlyGL){ onlyGL = true; return start(); }
  say(tries < 2 ? 'הכרטיס הגרפי הפסיק לעבוד. מנסה שוב…' : 'הכרטיס הגרפי לא עונה. הדף ממשיך לנסות לבד. לרוב עוזר לטעון את הדף מחדש.'); const s = [2, 5, 10][tries] || (tries < 16 ? 15 : 60); tries++; timer = setTimeout(() => { if(gen === mine) start(); }, s*1000); } }
document.addEventListener('visibilitychange', () => { if(!document.hidden && timer){ tries = 0; start(); } });      // the visitor is back: no more waiting
function stopped(){ const now = Date.now(); if(now-lostAt < 60000) onlyGL = true; else tries = 0; lostAt = now; setTimeout(start, 300); }                    // twice within a minute: go on through WebGL2, which looks the same
async function boot(forceGL){
  let my = ++gen; alive = busy = false; $('#load').hidden = false; say('טוען את המודל…'); await tick();
  const old = cv; cv = document.createElement('canvas'); cv.id = 'cv'; if(old){ old.addEventListener('webglcontextrestored', () => old.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(), {once:true}); old.replaceWith(cv); } else $('#stage').prepend(cv); if(R) R.dispose().catch(() => {});
  R = new T.WebGPURenderer({canvas:cv, antialias:true, alpha:false, forceWebGL:!!forceGL, powerPreference:'high-performance'}); R.outputColorSpace = T.LinearSRGBColorSpace; await R.init(); if(my !== gen) return;
  if (R.backend.compatibilityMode) throw new Error('WebGPU without its core features: three.js draws without edge smoothing there');   // start() goes on with WebGL2
  const gpu = !!R.backend.isWebGPUBackend;
  const gone = () => { if(my === gen){ alive = false; my = 0; stopped(); } }; R.onDeviceLost = gone; R.backend.device?.lost.then(gone);      // the graphics card stopped: start again by itself. three.js stays silent when the reason is "destroyed", so the card is asked as well
  scene = new T.Scene(); cam = new T.PerspectiveCamera(40, 1, .02, 5000); const at = unpack(); X = build(scene, at); base = JSON.parse(JSON.stringify(ST)); apply(X, base);
  for(const k of ['hila','env']) X.O[k].forEach(m => { m.matrixAutoUpdate = false; });
  size(); say('מחשב את צורת הגוף בכרטיס הגרפי…'); await tick();
  const bake = bakeBody(R); addFigure188(scene, X, bake); grains = [addEggGrains(scene, X, at), addMeridianGrains(scene, X, X.dist)]; glow = addGlow(R, scene, X, X.dist); X.O.vol188.matrixAutoUpdate = false;
  $('#path').textContent = gpu ? 'WebGPU' : 'WebGL2'; $('#path').title = gpu ? 'המנוע החדש פועל ישירות על הכרטיס הגרפי' : 'במכשיר הזה אין WebGPU, ולכן המנוע עובד דרך WebGL2, עם אותו קוד ואותו מראה';
  camera(0); values(0);
  for(const g of grains){ g.dt.value = 0; R.compute(g.step); }
  say('מכין את הציור של 2022…'); await tick(); show('2022'); await R.compileAsync(scene, cam); say('מכין את הציור של 188…'); await tick(); show('188'); await R.compileAsync(scene, cam); if(my !== gen) return;
  draw(); await done(); if(my !== gen) return; $('#load').hidden = true; alive = true; last = performance.now(); requestAnimationFrame(loop); window.__ready = gpu ? 'webgpu' : 'webgl2'; }
function size(){ if(!R) return; R.setPixelRatio(SM.dpr); R.setSize(innerWidth, innerHeight); }
addEventListener('resize', () => { size(); place(); });

const free = () => { const m = document.body.classList.contains('min'), p = $('#panel'), wide = innerWidth >= 1000; return {w:Math.max(80, innerWidth-(wide && !m ? p.offsetWidth : 0)), y:wide || m ? 0 : 56, h:Math.max(80, innerHeight-(wide || m ? 0 : p.offsetHeight+56))}; };
function camera(dt){ const k = dt ? 1-Math.exp(-dt*(drag.size ? 9 : 3.4)) : 1; O.th += (O.tth-O.th)*k; O.ph += (O.tph-O.ph)*k; O.d *= Math.exp((Math.log(O.td)-Math.log(O.d))*k); O.ty += (O.tty-O.ty)*k; O.tx += (O.ttx-O.tx)*k; const cx = O.tx*Math.cos(VIEWS.hand.th), cz = -O.tx*Math.sin(VIEWS.hand.th);
  cam.position.set(cx+O.d*Math.sin(O.ph)*Math.sin(O.th), O.ty+O.d*Math.cos(O.ph), cz+O.d*Math.sin(O.ph)*Math.cos(O.th)); cam.lookAt(cx, O.ty, cz); cam.aspect = innerWidth/Math.max(1, innerHeight); cam.near = Math.max(.01, O.d*.004); cam.far = O.d*4+800;
  // the buttons stand beside the model on a wide screen and under it on a narrow one: the model moves into the part that stays visible
  const f = free(); cam.aspect = f.w/f.h; cam.setViewOffset(f.w, f.h, 0, -f.y, innerWidth, innerHeight); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }

// every value is worked out by the same formulas as in frame() on the site
const TOR_A = [1.1, 3.4, 8.4, 17, 33, 68, 140], q0 = new T.Vector3(), mixA = (a, b, k) => a.map((x, i) => x+(b[i]-x)*k);
function values(dt){
  const {U, O:o} = X, D = O.d, kF = dt ? 1-Math.exp(-dt*5.5) : 1, gl = (k, t) => { SM[k] += (t-SM[k])*kF; if(Math.abs(SM[k]-t) < .004) SM[k] = t; return SM[k]; };
  const fl = gl('fl', S.noflow ? 0 : 1), G = SM.glow; X.U.mer188.value = SM.fl; gl('glow', S.bright ? 1 : 0); if(G !== SM.glow || !dt){ lightBlend(scene, SM.glow > .5); for(const k of ['hila0','hila1','hila2','hilaEnv']){ const u = k === 'hilaEnv' ? U.env : U.hila[+k[4]]; u.col.value.fromArray(mixA(ST.state[k].u.col, BRIGHT[k], SM.glow)); } U.vol.cl.array.forEach((c, i) => c.fromArray(mixA(ST.state.vol.u.cl[i], BRIGHT.vol[i], SM.glow))); for(const u of [U.vol, U.env, ...U.hila]) u.glow.value = SM.glow; }
  const g = SM.glow, pr = SM.dpr, px = cam.view.fullHeight*pr/(2*Math.tan(20*Math.PI/180)), near = Math.min(1, (5.5/D)**1.5), hn = cl((7-D)/3), vc = .28+.72*cl((D-.8)/3.2);
  const key = q0.set(.64, .768, 0).applyQuaternion(cam.quaternion).toArray(), rim = q0.set(.5, .72, -.48).applyQuaternion(cam.quaternion).toArray();
  let hl = 0; [.98, 1.04, 1.1].forEach((a, i) => { const u = U.hila[i], ins = D < a*.92; u.op.value = .9*(.5+.5*hn); u.hi.value = ins ? 0 : 1; u.cf.value = .05+.95*cl((D/a-1.05)/1.3); u.time.value = lt; u.key.value.fromArray(key); u.rimL.value.fromArray(rim); o.hila[i*2].visible = o.hila[i*2+1].visible = !ins; if(!ins) hl = 1; });
  { const u = U.env, ins = D < 1.04*.92; u.hi.value = ins ? 0 : .55+.45*hn; u.cf.value = cl((D/(u.k.value*1.15)-1)/1.2); u.time.value = lt; u.flow.value = fl; u.key.value.fromArray(key); o.env.forEach(m => m.visible = u.hi.value*u.cf.value > .003); }
  lod(o, px, D);
  { const u = U.vol; u.time.value = tm; u.ftm.value = lt; u.pxa.value = 1/px; u.bright.value = (.3+.7*near)*(.3+.7*cl((D-.6)/1.5)); u.fmode.value = S.fmode; u.fig.value = S.fmode === 2 ? 1 : .97; u.hilC.value.set(hl*near, .68*hl*near, .2*hl*near); }
  const hi = {vcol:vc, tubes:.5+.5*vc, chak:1.4*(1-.6*g), spiral:fl*.85*(1+1.4*(1-g))*1.25*(.5+.5*vc), fountain:fl*near}; for(const k in hi){ const u = U[k]; u.hi.value = hi[k]; u.time.value = k === 'chak' ? tm : lt; if(u.flow) u.flow.value = fl; if(u.ps) u.ps.value = px; if(u.pr) u.pr.value = pr; o[k].visible = hi[k] > .002; } U.vcol.X.value = .05*Math.abs(Math.cos(O.ph));
  U.spokes.op.value = .07*near; for(const k of ['meridians','merPts']){ U[k].time.value = lt; U[k].fl.value = fl; } U.meridians.op.value = .45*(1+1.4*(1-g))*(.3+.7*cl((D-.7)/1.6)); U.merPts.op.value = (1+1.4*(1-g))/2.4; U.merPts.ps.value = px; U.merPts.pr.value = pr; o.merPts.visible = fl > 0;
  // the torus field: exactly as today. It goes on moving when the model's own flow is off
  SM.tor += ((S.torus ? 1 : 0)-SM.tor)*(dt ? 1-Math.exp(-dt*2.4) : 1); if(!S.torus && SM.tor < .003) SM.tor = 0; SM.dn += ((S.both ? 1 : 0)-SM.dn)*(dt ? 1-Math.exp(-dt*2) : 1); const cyc = 9, tb = Math.sin(tm*2*Math.PI/cyc), ph = ((tm/cyc-.75)%1+1)%1, tbr = .75+.25*Math.cos(ph*2*Math.PI), win = q => ss(.045, .12, q)*(1-ss(.62, 1.05, q)), rk = TOR_A.map(a => win(a*1.34/D)), third = [...rk].sort((x, y) => y-x)[2] || 0;
  TOR_A.forEach((a0, i) => { const a = a0*(1+.055*tb), h = SM.tor*win(a*1.34/D)*tbr, m = o.tor[i]; m.visible = SM.tor > 0 && h > .004; if(!m.visible) return; m.matrixAutoUpdate = true; m.position.set(0, 0, 0); m.rotation.set(0, i*.61, 0); m.scale.setScalar(a); U.tor[i].forEach((u, j) => { u.ph.value = ph; u.pulse.value = rk[i] < third-1e-6 ? .3 : 1; u.dir.value.set(SM.dn, 1); u.hi.value = j ? h : h*.6; u.pr.value = pr; }); }); }
// what is drawn on each engine
function show(v){ const {O:o} = X, n = v === '188', L = n && S.light; o.vol.visible = !L; o.vol188.visible = !!L; o.eggGrains.visible = n && S.egg && X.U.fountain.hi.value > .002; o.merGrains.visible = n && S.mer && SM.fl > .002; }
function draw(){
  const two = S.ver === 'split', W = innerWidth, x = Math.round(free().w*S.split); R.setScissorTest(two);
  const one = (v, a, b, first) => { if(two) R.setScissor(a, 0, Math.max(1, b-a), innerHeight); show(v); R.autoClear = first; R.render(scene, cam); if(v === '188' && S.glow && SM.tor < .98){ glow.strength.value = .3*(1-SM.tor); glow.render(cam); } };        // beside the torus there is no glow: its light stays exactly as today
  if(two){ one('188', 0, x, true); one('2022', x, W, false); } else one(S.ver, 0, W, true); R.autoClear = true; }
const done = async () => { const b = R.backend; if(b.isWebGPUBackend){ await b.device.queue.onSubmittedWorkDone(); } else { const g = b.gl; g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); } };
function move(dt){ tm += dt; lt += dt*SM.fl; if(S.ver !== '2022') grains.forEach((g, i) => { if(i ? S.mer : S.egg){ g.dt.value = dt*SM.fl; R.compute(g.step); } }); }
let ema = 16, slow = 0, room = 0, since = 0, drawn = 0;
document.addEventListener('visibilitychange', () => { since = drawn = 0; last = performance.now(); });
function loop(now){ if(!alive || busy) return; const raw = Math.max(0, now-last)/1000, dt = Math.min(.05, raw); last = now; clock += dt; if(S.spin && !drag.size && clock-touched > 1.5) O.tth += dt*.14; camera(dt); values(dt); move(dt); draw();
  // sharpness as on the site: full, and down in small steps only on a really slow device (the same for both engines)
  ema += (Math.min(.2, raw)*1000-ema)*.05; since += raw; drawn++; if(since > 1.2){ const fps = drawn/since; since = drawn = 0; const lo = Math.min(DPR0, TOUCH ? 1.25 : 1); if(ema > (TOUCH ? 40 : 34) && SM.dpr > lo){ room = 0; if(++slow > 1){ slow = 0; SM.dpr = Math.max(lo, SM.dpr-.15); size(); } } else { slow = 0; if(ema < 20 && SM.dpr < DPR0-1e-3 && ++room > 4){ room = 0; SM.dpr = Math.min(DPR0, SM.dpr+.15); size(); } }
    $('#fps').textContent = (fps < 9.5 ? fps.toFixed(1) : Math.round(fps))+' תמונות בשנייה'+(SM.dpr < DPR0-.01 ? ' · החדות ירדה זמנית' : ''); }
  requestAnimationFrame(loop); }
// one after the other, without waiting for the screen: how long a picture takes on each engine. A slow device is waited for after every picture, so that the button answers soon
async function measure(){ if(!alive || busy) return; busy = true; const v0 = S.ver, out = {}, b = $('#meas'); b.disabled = true; $('#speed').textContent = 'מודד…'; await tick();
  for(const v of ['2022','188','2022','188']){ S.ver = v; draw(); await done(); const t1 = performance.now(); draw(); await done(); const each = performance.now()-t1 > 60 ? 1 : 8; let n = 0; const t = performance.now(); while(n < 40 && performance.now()-t < 1600){ move(1/60); values(1/60); draw(); n++; if(n%each === 0) await done(); } await done(); (out[v] ??= []).push((performance.now()-t)/n); await tick(); }
  S.ver = v0; busy = false; b.disabled = false; const a = Math.min(...out['2022']), c = Math.min(...out['188']); window.__speed = [a, c]; $('#speed').textContent = `זמן לתמונה: 2022: ${a.toFixed(1)} · 188: ${c.toFixed(1)} אלפיות שנייה`; last = performance.now(); requestAnimationFrame(loop); }

// fingers, mouse and keys
const drag = new Map(); let pin = 0, bar = false;
const touch = () => { touched = clock; };
$('#stage').addEventListener('pointerdown', e => { if(e.target.closest('#panel,#top')) return; if(e.target.closest('#bar')){ bar = true; } drag.set(e.pointerId, [e.clientX, e.clientY]); try { $('#stage').setPointerCapture(e.pointerId); } catch(_){} touch(); pin = 0; });
addEventListener('pointermove', e => { const p = drag.get(e.pointerId); if(!p) return; touch(); if(bar){ S.split = cl(e.clientX/free().w, .04, .96); place(); p[0] = e.clientX; return; }
  if(drag.size === 1){ O.tth -= (e.clientX-p[0])*.0062*Math.min(1, .35+O.d/3); O.tph = cl(O.tph-(e.clientY-p[1])*.0055*Math.min(1, .35+O.d/3), .03, 3.1); } p[0] = e.clientX; p[1] = e.clientY; if(drag.size === 2){ const [a, b] = [...drag.values()], d = Math.hypot(a[0]-b[0], a[1]-b[1]); if(pin) O.td = cl(O.td*pin/d, .42, 60); pin = d; } });
for(const n of ['pointerup','pointercancel']) addEventListener(n, e => { drag.delete(e.pointerId); pin = 0; if(!drag.size) bar = false; });
$('#stage').addEventListener('wheel', e => { if(e.target.closest('#panel')) return; e.preventDefault(); touch(); O.td = cl(O.td*Math.exp(e.deltaY*.0011), .42, 60); }, {passive:false});
addEventListener('keydown', e => { const k = e.key; if(k === 'ArrowLeft') O.tth += .12; else if(k === 'ArrowRight') O.tth -= .12; else if(k === 'ArrowUp') O.tph = cl(O.tph-.1, .03, 3.1); else if(k === 'ArrowDown') O.tph = cl(O.tph+.1, .03, 3.1); else if(k === '+' || k === '=') O.td = cl(O.td*.88, .42, 60); else if(k === '-') O.td = cl(O.td*1.13, .42, 60); else return; if(e.target.closest && e.target.closest('input')) return; touch(); });
function place(){ $('#bar').hidden = $('#lr').hidden = S.ver !== 'split'; $('#bar').style.left = $('#lr').style.width = Math.round(free().w*S.split)+'px'; $('#lr').style.width = free().w+'px'; $('#bar').setAttribute('aria-valuenow', Math.round(S.split*100)); }
function sync(){ $$('[data-ver]').forEach(b => b.setAttribute('aria-pressed', S.ver === b.dataset.ver)); $$('[data-t]').forEach(b => b.setAttribute('aria-pressed', !!S[b.dataset.t])); $$('[data-fm]').forEach(b => b.setAttribute('aria-pressed', S.fmode === +b.dataset.fm)); $('#gain').classList.toggle('off', S.ver === '2022'); $('[data-t=both]').disabled = !S.torus; place(); }
$$('[data-ver]').forEach(b => b.onclick = () => { S.ver = b.dataset.ver; sync(); }); $$('[data-t]').forEach(b => b.onclick = () => { S[b.dataset.t] = !S[b.dataset.t]; sync(); }); $$('[data-fm]').forEach(b => b.onclick = () => { S.fmode = +b.dataset.fm; sync(); });
$$('[data-view]').forEach(b => b.onclick = () => { const v = VIEWS[b.dataset.view], n = Math.round((O.tth-v.th)/(2*Math.PI))*2*Math.PI; O.tth = v.th+n; O.tph = v.ph; O.td = v.d*(innerWidth < innerHeight*.62 && v.d > 2 ? .62*innerHeight/innerWidth*.86 : 1); O.tty = v.ty; O.ttx = v.tx || 0; if(v.torus) S.torus = true; touched = clock+2; sync(); });
$('#meas').onclick = measure; $('#fold').onclick = () => { const m = document.body.classList.toggle('min'); $('#fold').textContent = m ? 'הצגת הכפתורים' : 'הסתרת הכפתורים'; $('#fold').setAttribute('aria-expanded', !m); place(); };
$('#bar').addEventListener('keydown', e => { if(e.key === 'ArrowLeft' || e.key === 'ArrowRight'){ S.split = cl(S.split+(e.key === 'ArrowLeft' ? -.03 : .03), .04, .96); place(); e.stopPropagation(); } });
$$('[data-n=egg]').forEach(e => e.textContent = EGG_N.toLocaleString('he')); $$('[data-n=mer]').forEach(e => e.textContent = MER_N.toLocaleString('he'));
sync(); if(dbg) window.__x = {S, O, SM, get X(){ return X; }, get R(){ return R; }, get cam(){ return cam; }, get glow(){ return glow; }, get grains(){ return grains; }, VIEWS, sync, measure, done, stop(){ alive = false; }, async frame(n = 1, dt = 1/60){ for(let i=0;i<n;i++){ camera(dt); values(dt); move(dt); } camera(0); values(dt); draw(); await done(); const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; draw(); c.getContext('2d').drawImage(cv, 0, 0); return c.toDataURL('image/png'); }, async step(n){ for(let i=0;i<n;i++){ values(1/60); move(1/60); draw(); await done(); } }, setT(a){ tm = lt = a; }, lose(){ if(R.backend.isWebGPUBackend) R.onDeviceLost({}); else R.backend.gl.getExtension('WEBGL_lose_context').loseContext(); }, boot};
start();
