// A small page that already does what every page of this kind needs: one code for WebGPU and WebGL2, colours as in the old three.js, before/after on the same moment,
// recovery when the graphics card stops, full sharpness, an honest counter, and the handles that the test scripts use (window.__ready, window.__x).
// Replace build() with the real scene. Keep the rest.
import * as T from 'three/webgpu';
import { Fn, If, vec2, vec3, vec4, float, uniform, positionGeometry, positionWorld, normalWorld, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, modelWorldMatrix, screenSize, varyingProperty, instancedArray, instanceIndex, hash, normalize, cross, dot, max, sin, exp, mix, pow } from 'three/tsl';

T.ColorManagement.enabled = false;                                       // an old model writes its colours straight to the screen: without these two lines (this and outputColorSpace) they change
const $ = s => document.querySelector(s), HASH = location.hash, TOUCH = matchMedia('(pointer:coarse)').matches, DPR0 = Math.min(devicePixelRatio || 1, 2);
const S = { ver: 'new' };                                                // what the person chose. It lives outside boot(), so that it survives a restart
const SOFTEN = false;                                                  // true: small steps down in sharpness on a really slow device. Only where the old page did so too, or the person agreed: it is another picture
let R, scene, cam, X, cv, gen = 0, tries = 0, timer = 0, lostAt = -1e9, onlyGL = /webgl/.test(HASH), alive = false, busy = false, last = 0, clock = 0, dpr = DPR0;

/* ---- the scene ---- */
function build() {
  const time = uniform(0), dt = uniform(0), sun = normalize(vec3(.6, .7, .5)), N = 20000;
  const shade = soft => Fn(() => { const n = normalize(normalWorld), v = normalize(cameraPosition.sub(positionWorld)), l = max(dot(n, sun), 0), rim = pow(max(float(1).sub(dot(n, v)), 0), 3); return vec4(vec3(.85, .42, .30).mul(l.mul(.9).add(.08)).add(vec3(.35, .5, 1).mul(rim).mul(soft)), 1); })();
  const mesh = (fragment, name) => { const m = new T.NodeMaterial(); m.fog = m.lights = false; m.fragmentNode = fragment; const o = new T.Mesh(new T.SphereGeometry(1, 96, 64), m); o.name = name; scene.add(o); return o; };
  const old = mesh(shade(0), 'old'), fresh = mesh(shade(1), 'new');
  // points moved by the graphics card itself. WebGPU has no large points: each is an instanced square
  const pos = instancedArray(N, 'vec4'), init = Fn(() => { const a = hash(instanceIndex).mul(6.2832), y = hash(instanceIndex.add(7919)).mul(2).sub(1), r = max(y.mul(y).oneMinus(), 0).sqrt(); pos.element(instanceIndex).assign(vec4(vec3(a.cos().mul(r), y, a.sin().mul(r)).mul(hash(instanceIndex.add(104729)).mul(.5).add(1.15)), hash(instanceIndex.add(15485863)))); })().compute(N);
  const step = Fn(() => { const p = pos.element(instanceIndex), q = p.xyz.toVar(), v = cross(vec3(0, 1, 0), q).add(vec3(0, sin(q.x.mul(4).add(time)).mul(.12), 0)); pos.element(instanceIndex).assign(vec4(normalize(q.add(v.mul(dt))).mul(q.length()), p.w)); })().compute(N);
  const P = pos.toAttribute(), c = varyingProperty('vec2', 'vCorner'), g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = N;
  const m = new T.NodeMaterial(); Object.assign(m, { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcColorFactor });
  m.vertexNode = Fn(() => { const e = cameraProjectionMatrix.mul(cameraViewMatrix.mul(modelWorldMatrix.mul(vec4(P.xyz, 1)))).toVar(), size = float(.012).mul(cameraProjectionMatrix.element(1).y).mul(screenSize.y).mul(.5).div(e.w); c.assign(positionGeometry.xy); return vec4(e.xy.add(positionGeometry.xy.mul(size).mul(2).div(screenSize).mul(e.w)), e.zw); })();
  m.fragmentNode = Fn(() => { const a = exp(dot(c, c).mul(-18)).sub(.011).max(0); return vec4(mix(vec3(1, .6, .2), vec3(.6, .85, 1), P.w).mul(a).mul(.8), 0); })();
  const grains = new T.Mesh(g, m); grains.frustumCulled = false; grains.renderOrder = 5; scene.add(grains);
  return { time, dt, step, init, show(v) { old.visible = v === 'old'; fresh.visible = grains.visible = v === 'new'; } };
}
function place() { const a = clock * .15; cam.position.set(Math.sin(a) * 4.2, 1.1, Math.cos(a) * 4.2); cam.lookAt(0, 0, 0); }

/* ---- the frame around it ---- */
const tick = () => new Promise(r => setTimeout(r, 20));
// starting, and starting again after the graphics card stopped. Browsers refuse graphics for a while after two crashes in a row (Chrome: until the person loads the page again, or some minutes),
// so a failed start is tried again with longer and longer pauses, and the page says what the person can do
async function start() { clearTimeout(timer); timer = 0; const mine = gen + 1; try { await boot(onlyGL); } catch (e) { if (gen !== mine) return; console.error(e); if (!onlyGL) { onlyGL = true; return start(); }
  const s = [2, 5, 10][tries] || (tries < 16 ? 15 : 60); tries++; $('#load').textContent = tries < 3 ? 'The graphics of this device stopped. Trying again…' : 'The graphics of this device do not answer. The page keeps trying; loading it again usually helps.'; timer = setTimeout(() => { if (gen === mine) start(); }, s * 1000); } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && timer) { tries = 0; start(); } });                                        // the person is back: no more waiting
function stopped() { const now = Date.now(); if (now - lostAt < 60000) onlyGL = true; else tries = 0; lostAt = now; setTimeout(start, 300); }                                                                // twice within a minute: go on with WebGL2, which looks the same
async function boot(forceGL) {
  let my = ++gen; alive = busy = false; window.__ready = null; $('#load').hidden = false; await tick();
  const old = cv; cv = document.createElement('canvas'); if (old) { old.addEventListener('webglcontextrestored', () => old.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(), { once: true }); old.replaceWith(cv); }          // the browser gives a lost WebGL2 back to its old canvas later: hand it back, it only takes memory
  else $('#stage').append(cv); if (R) R.dispose().catch(() => {});          // a canvas that lost its card is not used again
  R = new T.WebGPURenderer({ canvas: cv, antialias: true, forceWebGL: forceGL, powerPreference: 'high-performance' }); R.outputColorSpace = T.LinearSRGBColorSpace; await Promise.race([R.init(), new Promise((_, no) => setTimeout(() => no(new Error('the graphics card did not answer')), 20000))]); if (my !== gen) return;
  if (R.backend.compatibilityMode) throw new Error('WebGPU without its core features: three.js draws without edge smoothing there');   // start() goes on with WebGL2
  const gone = () => { if (my === gen) { alive = false; my = 0; stopped(); } }; R.onDeviceLost = gone;                      // three.js calls it on both paths,
  R.backend.device?.lost.then(gone);                                                                                     // but not when the reason is "destroyed", which a browser can also give for a loss the page did not cause
  scene = new T.Scene(); scene.background = new T.Color(0x070a18); cam = new T.PerspectiveCamera(35, 1, .1, 100); X = build(); size(); place(); R.compute(X.init);
  for (const v of ['old', 'new']) { X.show(v); await R.compileAsync(scene, cam); if (my !== gen) return; }                // both looks are prepared before the first picture, so the button answers at once
  draw(); await done(); if (my !== gen) return; $('#load').hidden = true; alive = true; last = performance.now(); requestAnimationFrame(loop); window.__ready = R.backend.isWebGPUBackend ? 'webgpu' : 'webgl2';
}
function size() { if (!R) return; R.setPixelRatio(dpr); R.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
function draw() { X.show(S.ver); R.render(scene, cam); }
function advance(dt) { clock += dt; X.time.value = clock; X.dt.value = dt; if (S.ver === 'new') R.compute(X.step); place(); }
// waits until the graphics card has really finished
async function done() { const b = R.backend; if (b.isWebGPUBackend) await b.device.queue.onSubmittedWorkDone(); else { const g = b.gl; g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); } }
let ema = 16, slow = 0, room = 0, since = 0, drawn = 0; document.addEventListener('visibilitychange', () => { since = drawn = 0; last = performance.now(); });
function loop(now) { if (!alive || busy) return; const raw = Math.max(0, now - last) / 1000; last = now; advance(Math.min(.05, raw)); draw(); ema += (Math.min(.2, raw) * 1000 - ema) * .05; since += raw; drawn++;
  if (since > 1.2) { const fps = drawn / since; since = drawn = 0; const lo = Math.min(DPR0, TOUCH ? 1.25 : 1);
    if (SOFTEN) { if (ema > (TOUCH ? 40 : 34) && dpr > lo) { room = 0; if (++slow > 1) { slow = 0; dpr = Math.max(lo, dpr - .15); size(); } } else { slow = 0; if (ema < 20 && dpr < DPR0 && ++room > 4) { room = 0; dpr = Math.min(DPR0, dpr + .15); size(); } } }
    $('#info').textContent = `${window.__ready} · ${fps < 9.5 ? fps.toFixed(1) : Math.round(fps)} pictures a second`; }                                                   // counts pictures that were drawn: an average with a ceiling shows slow devices as fast
  requestAnimationFrame(loop); }
async function measure() { if (!alive || busy) return; busy = true; const was = S.ver, out = {};
  for (const v of ['old', 'new', 'old', 'new']) { S.ver = v; draw(); await done(); const t1 = performance.now(); draw(); await done(); const each = performance.now() - t1 > 60 ? 1 : 8; let n = 0; const t = performance.now(); while (n < 40 && performance.now() - t < 1500) { advance(1 / 60); draw(); if (++n % each === 0) await done(); } await done(); (out[v] ??= []).push((performance.now() - t) / n); await tick(); }
  S.ver = was; busy = false; window.__speed = [Math.min(...out.old), Math.min(...out.new)]; $('#info').textContent = `before ${window.__speed[0].toFixed(1)} ms · after ${window.__speed[1].toFixed(1)} ms a picture`; last = performance.now(); requestAnimationFrame(loop); }
function sync() { document.querySelectorAll('[data-ver]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ver === S.ver)); }
document.querySelectorAll('[data-ver]').forEach(b => b.onclick = () => { S.ver = b.dataset.ver; sync(); }); $('#meas').onclick = measure; addEventListener('resize', size); sync();

// the handles of the test scripts, only with #dbg: pictures that depend on nothing but the number of steps
if (/dbg/.test(HASH)) window.__x = { S, sync, measure, get R() { return R; }, get cam() { return cam; }, get clock() { return clock; }, stop() { alive = false; },
  next() { R._nodes.nodeFrame.update(); },                                                                              // a shadow is renewed once per frame of the browser: pictures drawn by a test have to say that a new one begins
  async step(n) { for (let i = 0; i < n; i++) { this.next(); advance(1 / 60); draw(); await done(); } },
  async frame(n = 8) { alive = false; clock = 0; R.compute(X.init); for (let i = 0; i < n; i++) advance(1 / 20); this.next(); draw(); await done(); const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; draw(); c.getContext('2d').drawImage(cv, 0, 0); return c.toDataURL('image/png'); } };
start();
