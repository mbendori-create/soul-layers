// The parts of the model that the example shows, drawn on WebGPU with the same formulas as on the site ("as today").
import * as T from 'three/webgpu';
import { Fn, If, vec2, vec3, vec4, float, uniform, uniformArray, attribute, varyingProperty, positionGeometry, normalGeometry, uv, modelWorldMatrix, cameraViewMatrix, cameraProjectionMatrix, cameraPosition,
  screenCoordinate, screenSize, fract, exp, pow, sin, cos, abs, max, min, mix, step, smoothstep, normalize, cross, dot, length, sign, log, select, atan, mod, mat3, sub, add, mul } from 'three/tsl';
import geometry from '../gen/geo.js';
import * as P from '../gen/parts.js';

export const G = geometry(T);
const C = P.common({});
export const common = C;
const v3 = (x = 0, y = 0, z = 0) => uniform(new T.Vector3(x, y, z)), v2 = (x = 0, y = 0) => uniform(new T.Vector2(x, y)), v4 = (x = 0, y = 0, z = 0, w = 0) => uniform(new T.Vector4(x, y, z, w)), f1 = (x = 0) => uniform(x);
const arr = (n, t) => uniformArray(Array.from({length:n}, () => t === 'float' ? 0 : t === 'vec3' ? new T.Vector3() : new T.Vector4()), t);
export const make = { v2, v3, v4, f1, arr };
// the ways a layer is laid on the picture (see src/app.html: OVER, SCREEN, BEAM, TLIGHT, LIGHT)
const cust = (s, d, sa, da) => ({transparent:true, depthWrite:false, blending:T.CustomBlending, blendSrc:s, blendDst:d, ...(sa ? {blendSrcAlpha:sa, blendDstAlpha:da} : {})});
export const BL = {over:cust(T.OneFactor, T.OneMinusSrcAlphaFactor), screen:cust(T.OneFactor, T.OneMinusSrcColorFactor, T.OneFactor, T.OneMinusSrcAlphaFactor), beam:cust(T.OneFactor, T.OneFactor), torus:cust(T.SrcAlphaFactor, T.OneFactor)};
export const fcoord = vec2(screenCoordinate.x, screenSize.y.sub(screenCoordinate.y));                    // the pixel, counted from below as in WebGL
export const mat = (blend, vertex, fragment, o = {}) => { const m = new T.NodeMaterial(); Object.assign(m, {fog:false, lights:false, depthTest:false}, blend, o); m.vertexNode = vertex; m.fragmentNode = fragment; return m; };
export const world = p => modelWorldMatrix.mul(vec4(p, 1)), clipW = w => cameraProjectionMatrix.mul(cameraViewMatrix).mul(w), clip = p => cameraProjectionMatrix.mul(cameraViewMatrix.mul(modelWorldMatrix.mul(vec4(p, 1))));
export const viewZ = p => cameraViewMatrix.mul(modelWorldMatrix.mul(vec4(p, 1))).z.negate();
const OUT = vec4(2, 2, 2, 1);
const add3 = (scene, o, ro) => { o.renderOrder = ro; o.frustumCulled = false; scene.add(o); return o; };
/* Points of light: WebGPU has no large points, so each is a small square, exactly where the point's square was.
   center(): the place on the screen (clip space), size(): the width in pixels */
export function dotGeo(g, n){ const q = new T.InstancedBufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute([-.5,-.5,0, .5,-.5,0, .5,.5,0, -.5,.5,0], 3)); q.setIndex([0,1,2, 0,2,3]);
  for(const k in g) q.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(g[k][0]), g[k][1])); q.instanceCount = n; return q; }
export const corner = positionGeometry.xy;
export const quadAt = (c, size) => vec4(c.xy.add(corner.mul(size).mul(2).div(screenSize).mul(c.w)), c.z, c.w);

export function build(scene, at){
  const U = {}, O = {};
  // the background
  { const u = U.bg = {hc:f1(0), n:arr(3, 'vec3'), h:arr(3, 'vec3')}, vu = varyingProperty('vec2', 'vBu');
    const f = Fn(() => { const r = length(vec2(vu.x.sub(.5).div(.7071068), sub(.55, vu.y).div(.7778175))).toVar(), c = i => mix(u.n.element(i), u.h.element(i), u.hc);
      return vec4(C.dither(select(r.lessThan(.45), mix(c(0), c(1), r.div(.45)), mix(c(1), c(2), r.sub(.45).div(.55).clamp(0, 1))), 0, fcoord), 1); });
    O.bg = add3(scene, new T.Mesh(new T.PlaneGeometry(2, 2), mat({transparent:false, depthWrite:false, blending:T.NoBlending}, Fn(() => { vu.assign(positionGeometry.xy.mul(.5).add(.5)); return vec4(positionGeometry.xy, 1, 1); })(), f())), -100); }
  // the walls of the golden egg: three shells and the envelope, each with a far and a near half
  const SPHS = [new T.SphereGeometry(1, 40, 26), new T.SphereGeometry(1, 72, 46), new T.SphereGeometry(1, 128, 80)], SPH = SPHS[2], ENVS = [G.envelope(.036), G.envelope(.018)], envG = ENVS[1]; O.lod = {SPHS, ENVS}; U.hila = []; O.hila = [];
  for(let i=0;i<3;i++){
    const u = {col:v3(), fn:v3(1,1,1), sc:v3(1,1,1), key:v3(), rimL:v3()}; for(const k of ['op','M','P','th','hat','hi','cutc','a0','rot','gw','cf','disp','ix','time','seed','gloss','gn','grid','glow','veil','egg']) u[k] = f1(0); U.hila.push(u);
    const vW = varyingProperty('vec3', 'vWs'), vN = varyingProperty('vec3', 'vNs'), vUv = varyingProperty('vec2', 'vUs'), vF = varyingProperty('vec3', 'vFs');
    const vert = Fn(() => { const n = normalize(positionGeometry).toVar(), q = n.mul(1.6).add(u.seed.mul(17)).toVar(), a = C.snoise(q.add(vec3(0, u.time.mul(-.045), u.time.mul(.02)))).toVar();
      const g = a.yzw.sub(n.mul(dot(n, a.yzw))).toVar(); vF.assign(vec3(a.x, C.snoise(q.mul(2.3).add(cross(n, g).mul(.3)).add(vec3(u.time.mul(.03), 0, 0))).x, n.y));
      const p = positionGeometry.mul(add(1, mul(.003, a.x))).toVar(), nr = normalGeometry.sub(g.mul(.02)).div(u.sc.mul(u.sc)).toVar(); p.xz.assign(p.xz.mul(add(1, u.egg.mul(p.y))));
      const w = world(p).toVar(); vW.assign(w.xyz); vN.assign(normalize(mat3(modelWorldMatrix).mul(nr))); vUv.assign(uv()); return clipW(w); });
    for(const [side, S, near] of [[T.BackSide, .38, -1], [T.FrontSide, 1, 1]]){ const {light, ...z} = C, W = P.wall({...C, ...u, tim:u.time, SIDE:float(S), ORDER:add(100, u.ix.mul(near))});
      const m = new T.Mesh(SPH, mat(BL.over, vert(), W.wallColor(vW, vN, vUv, vF, cameraPosition, fcoord), {side})); add3(scene, m, near < 0 ? 3 - i*.01 : 3.2 + i*.01); O.hila.push(m); m.userData.i = i; } }
  { const u = U.env = {col:v3(), key:v3()}; for(const k of ['hi','cf','cutc','a0','k','morph','infl','cy','lines','ph','time','flow','ix','grid','glow','veil']) u[k] = f1(0); O.env = [];
    const vW = varyingProperty('vec3', 'vWe'), vN = varyingProperty('vec3', 'vNe'), vL = varyingProperty('vec3', 'vLe'), vF = varyingProperty('float', 'vFe');
    const vert = Fn(() => { const p = positionGeometry.add(normalGeometry.mul(u.infl.add(u.morph.mul(.5)))).toVar(); p.y.subAssign(u.cy); vL.assign(p); vN.assign(normalGeometry);
      vF.assign(C.snoise(p.mul(vec3(3.4, 2.2, 3.4)).add(vec3(u.ph.mul(13), u.time.mul(-.16), u.time.mul(.05)))).x); const w = world(p.mul(u.k)).toVar(); vW.assign(w.xyz); return clipW(w); });
    for(const [side, S, near] of [[T.BackSide, .38, -1], [T.FrontSide, 1, 1]]){ const E = P.env({...C, ...u, tim:u.time, SIDE:float(S), ORDER:add(100, u.ix.mul(near))});
      O.env.push(add3(scene, new T.Mesh(envG, mat(BL.over, vert(), E.envColor(vW, vN, vL, vF, cameraPosition, fcoord), {side})), near < 0 ? 3 - .01 + .005 : 3.2 + .01 - .005)); } }
  // the figure and the six bodies of light around it
  { const u = U.vol = {B:v3(.95, 1.32, .66), off:v3(), hilC:v3(), selC:v3(), ck:arr(7, 'vec4'), on:arr(6, 'float'), cl:arr(6, 'vec3'), of:arr(6, 'float')}; for(const k of ['brf','time','cutc','qd','pxa','vx','glow','bright','fg','fig','xr','ftm','chk','dens','fmode','figOn']) u[k] = f1(0);
    const F = P.figure({...u, tim:u.time}), vW = varyingProperty('vec3', 'vWf');
    const m = mat(BL.over, Fn(() => { const w = world(positionGeometry).toVar(); vW.assign(w.xyz); return clipW(w); })(), F.figureColor(vW, cameraPosition, fcoord), {side:T.BackSide});
    O.vol = add3(scene, new T.Mesh(new T.BoxGeometry(1.9, 2.64, 1.32), m), 10); }
  // the vortex: the column of light, its 12 tubes, and the light that flows down it in a spiral
  { const u = U.vcol = {}; for(const k of ['H','F','X','time','flow','hi']) u[k] = f1(0); const V = P.vortex({...C, ...u, tim:u.time});
    const vy = varyingProperty('float', 'vVy'), vN = varyingProperty('vec3', 'vVn'), vW = varyingProperty('vec3', 'vVw'), vF = varyingProperty('float', 'vVf'), vG = varyingProperty('float', 'vVg'), HALO = 3.4;
    const rad = (y, L) => abs(y).mul(.0036).add(.016).mul(HALO).add(u.F.mul(L).mul(pow(smoothstep(.72, 1, abs(y).div(L)), 2.2)));
    const vert = Fn(() => { const L = u.H.mul(add(1, u.X)).toVar(), y = positionGeometry.y.mul(L).toVar(), r = rad(y, L).toVar(), nn = normalGeometry; vy.assign(y); const p = vec3(positionGeometry.x.mul(r), y, positionGeometry.z.mul(r));
      vG.assign(smoothstep(1.02, 2.2, r.div(abs(y).mul(.0036).add(.016).mul(HALO)))); vF.assign(C.snoise(vec3(nn.x.mul(1.3), sign(y).mul(log(add(1, abs(y).mul(3)))).mul(2.2).add(u.time.mul(.8)), nn.z.mul(1.3))).x);
      vN.assign(normalize(vec3(nn.x, 0, nn.z))); const w = world(p).toVar(); vW.assign(w.xyz); return clipW(w); });
    O.vcol = add3(scene, new T.Mesh(new T.CylinderGeometry(1, 1, 2, 28, 600, true), mat(BL.beam, vert(), V.vortexColor(vy, vN, vW, vF, vG, cameraPosition, fcoord))), 8); }
  { const u = U.tubes = {}; for(const k of ['time','flow','hi','H']) u[k] = f1(0); const vy = varyingProperty('float', 'vTy'), vk = varyingProperty('float', 'vTk');
    const f = Fn(() => { const s = sign(vy).mul(log(add(1, abs(vy).mul(3)))), f = add(.3, u.flow.mul(.95).mul(pow(sin(s.mul(14).add(u.time.mul(3)).add(vk.mul(.5236))).mul(.4995).add(.5005), 8)));
      return C.light(vec3(1, .85, .4).mul(f).mul(.55).mul(u.hi).mul(sub(1, smoothstep(.85, 1, abs(vy).div(u.H)))), 81, fcoord); });
    O.tubes = add3(scene, new T.LineSegments(G.tg, mat(BL.beam, Fn(() => { vy.assign(positionGeometry.y); vk.assign(attribute('tk', 'float')); return clip(positionGeometry); })(), f())), 9); }
  const spiralGeo = dotGeo({pos:[at.spiral.position, 3]}, at.spiral.position.length/3);
  { const u = U.spiral = {}; for(const k of ['time','hi','ps','pr','Y']) u[k] = f1(0); const va = varyingProperty('float', 'vSa'), vb = varyingProperty('float', 'vSb'), vp = varyingProperty('vec2', 'vSp'), q = attribute('pos', 'vec3');
    const vert = Fn(() => { const w = fract(q.x.add(u.time.mul(.075))).toVar(), y = u.Y.mul(sub(1, w.mul(2))).toVar(), r = abs(y).mul(.0036).add(.016).mul(1.7), a = q.y.add(y.mul(9)).add(u.time.mul(1.6)).toVar(), n = vec3(cos(a), 0, sin(a)).toVar(), p = vec3(n.x.mul(r), y, n.z.mul(r)).toVar();
      const V = normalize(cameraPosition.sub(world(vec3(0, y, 0)).xyz)).toVar(), s = C.psize(mul(.021, u.ps).div(viewZ(p)), u.pr, 26).toVar(); vb.assign(s.z); vp.assign(corner.add(.5));
      va.assign(q.z.mul(smoothstep(0, .07, w)).mul(sub(1, smoothstep(.93, 1, w))).mul(s.y).mul(mix(.55, 1, smoothstep(-.6, .5, dot(n, V)))).mul(sub(1, pow(abs(V.y), 6).mul(.6)))); return quadAt(clip(p), s.x); });
    O.spiral = add3(scene, new T.Mesh(spiralGeo, mat(BL.screen, vert(), Fn(() => C.light(vec3(1, .92, .62).mul(C.bokeh(vb, vp)).mul(va).mul(u.hi), 82, fcoord))())), 22); }
  { const u = U.chak = {}; for(const k of ['time','hi','pr','ps']) u[k] = f1(0); const g = dotGeo({pos:[G.CHAKRAS.flatMap(c => [0, c[2], 0]).concat([0,0,0]), 3], col:[G.CHAKRAS.flatMap(c => new T.Color(c[1]).toArray()).concat([1,1,1]), 3], sz:[[1,1,1,1,1,1,1,.55], 1], pk:[[4,6,10,12,16,2,20,0], 1]}, 8);
    const vc = varyingProperty('vec3', 'vCc'), vp = varyingProperty('float', 'vCk'), pc = varyingProperty('vec2', 'vCp'), q = attribute('pos', 'vec3');
    const vert = Fn(() => { vc.assign(attribute('col', 'vec3')); vp.assign(attribute('pk', 'float')); pc.assign(vec2(corner.x.add(.5), sub(.5, corner.y))); return quadAt(clip(q), min(attribute('sz', 'float').mul(.044).mul(add(1, sin(u.time.mul(2).add(q.y.mul(9))).mul(.15))).mul(u.ps).div(viewZ(q)), u.pr.mul(36))); });
    const f = Fn(() => { const d = pc.sub(.5).toVar(), r = length(d).toVar(), vk = vp.add(.5).floor().toVar(), a = exp(r.mul(r).mul(-22)).add(exp(r.mul(r).mul(-140))).toVar();
      If(vk.greaterThan(.5), () => { const an = atan(d.y, d.x).add(u.time.mul(vk.mul(.015).add(.7)).mul(select(mod(vk, 4).lessThan(2), -1, 1))); a.addAssign(pow(cos(an.mul(vk)).mul(.4995).add(.5005), 2).mul(sub(1, smoothstep(.17, .5, r))).mul(smoothstep(.05, .19, r)).mul(.75)); });
      return C.light(mix(vc, vec3(1), exp(r.mul(r).mul(-200))).mul(a).mul(1.3).mul(sub(1, smoothstep(.36, .5, r))).mul(u.hi).mul(step(r, .5)), 95, fcoord); });
    O.chak = add3(scene, new T.Mesh(g, mat(BL.screen, vert(), f())), 21); }
  // the 12 channels on the skin: the line, and the points of light along it
  const LINE = (u, vs) => Fn(() => { const f = u.base.add(sub(1, u.base).mul(mix(.3, pow(sin(vs.mul(u.fq).sub(u.time.mul(u.sp))).mul(.4995).add(.5005), u.sh), u.fl))); return C.light(u.op.mul(u.vis).mul(f).mul(mix(1, sub(1, vs), u.fade)).mul(u.col), 64, fcoord); });
  { const u = U.meridians = {col:v3()}; for(const k of ['op','vis','time','fl','sp','fq','base','sh','fade']) u[k] = f1(0); const vs = varyingProperty('float', 'vMs');
    O.meridians = add3(scene, new T.LineSegments(G.polyGeo(G.merLines), mat(BL.screen, Fn(() => { vs.assign(attribute('s', 'float')); return clip(positionGeometry); })(), LINE(u, vs)())), 22); }
  { const u = U.merPts = {}; for(const k of ['time','fl','op','vis','pr','ps']) u[k] = f1(0); const g = dotGeo({pos:[at.merPts.position, 3], q:[at.merPts.q, 3]}, at.merPts.q.length/3), pos = attribute('pos', 'vec3'), q = attribute('q', 'vec3');
    const va = varyingProperty('float', 'vPa'), vb = varyingProperty('float', 'vPb'), vp = varyingProperty('vec2', 'vPp');
    const vert = Fn(() => { const f = fract(u.time.mul(.42).sub(q.x.mul(2.6)).add(q.y)), h = exp(pow(abs(f.sub(.5)).mul(5), 2).negate()).toVar(), p = pos.add(normalize(vec3(pos.x.mul(.4), 0, pos.z).add(1e-4)).mul(.006).mul(q.z.sub(.3))).toVar();
      const s = C.psize(h.mul(q.z).mul(.0036).add(.0032).mul(u.ps).div(viewZ(p)), u.pr, 14).toVar(); vb.assign(s.z); vp.assign(corner.add(.5));
      va.assign(h.mul(.85).mul(q.z.mul(.7).add(.3)).add(.06).mul(s.y).mul(sub(1, smoothstep(.60, .65, pos.y).mul(smoothstep(-.03, .03, pos.z))))); return quadAt(clip(p), s.x); });
    O.merPts = add3(scene, new T.Mesh(g, mat(BL.screen, vert(), Fn(() => C.light(mix(vec3(.35, .85, 1), vec3(.85, 1, 1), va.mul(.4)).mul(C.bokeh(vb, vp)).mul(va).mul(u.vis).mul(u.fl).mul(u.op), 82, fcoord))())), 22); }
  // the fountain of the golden egg: up along the axis, and down on the outside
  { const u = U.fountain = {}; for(const k of ['time','a','b','cutc','hi','pr','ps']) u[k] = f1(0); const g = dotGeo({pos:[at.fountain.position, 3], k:[at.fountain.k, 1]}, at.fountain.k.length), q = attribute('pos', 'vec3'), k = attribute('k', 'float');
    const va = varyingProperty('float', 'vEa'), vb = varyingProperty('float', 'vEb'), vp = varyingProperty('vec2', 'vEp');
    const vert = Fn(() => { const ph = q.x, w = fract(q.y.add(u.time.mul(q.z)).sub(k.mul(.052))).toVar(), res = vec4(OUT).toVar(), p = vec3(0).toVar(), s = vec3(0).toVar(); vp.assign(corner.add(.5)); va.assign(0); vb.assign(0);
      If(w.lessThan(.78), () => { const th = w.div(.78).mul(3.14159), y = cos(th).toVar(), sn = sin(th).toVar(), n = vec3(sn.mul(cos(ph)), y, sn.mul(sin(ph))).toVar(), e = y.mul(G.EGG).add(1).toVar(); p.assign(vec3(n.x.mul(u.a).mul(e), y.mul(u.b), n.z.mul(u.a).mul(e)));
        p.addAssign(cross(n, C.snoise(n.mul(2.4).add(vec3(0, u.time.mul(.1), 0))).yzw).mul(sn).mul(.012));
        const fc = dot(n, normalize(cameraPosition.sub(world(p).xyz))); s.assign(C.psize(mix(.0150, .0050, k.sqrt()).mul(u.ps).div(viewZ(p)), u.pr, 18)); va.assign(sn.mul(.6).add(.4).mul(.95).mul(pow(sub(1, k), 1.3)).mul(s.y).mul(mix(.45, 1, smoothstep(-.5, .4, fc)))); vb.assign(s.z); res.assign(clip(p));
      }).ElseIf(k.lessThanEqual(.001).and(fract(ph.mul(7.31)).lessThanEqual(.818)), () => { const v = w.sub(.78).div(.22); p.assign(vec3(cos(ph).mul(.03), mix(u.b.negate(), u.b, v), sin(ph).mul(.03))); s.assign(C.psize(mul(.031, u.ps).div(viewZ(p)), u.pr, 40)); va.assign(s.y.mul(.5)); vb.assign(s.z); res.assign(clip(p)); });
      return select(p.x.greaterThan(u.cutc.mul(u.a)).and(p.z.greaterThan(u.cutc.mul(u.a))), OUT, quadAt(res, s.x)); });
    O.fountain = add3(scene, new T.Mesh(g, mat(BL.screen, vert(), Fn(() => C.light(vec3(1, .84, .42).mul(C.bokeh(vb, vp)).mul(va).mul(1.15).mul(u.hi), 96, fcoord))())), 5); }
  { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at.spokes.position, 3)); g.setAttribute('col', new T.Float32BufferAttribute(at.spokes.color, 3)); const op = f1(.07), vc = varyingProperty('vec3', 'vKc'); U.spokes = {op};
    O.spokes = add3(scene, new T.LineSegments(g, mat(BL.screen, Fn(() => { vc.assign(attribute('col', 'vec3')); return clip(positionGeometry); })(), vec4(vc.mul(op), op))), 1); }
  // the torus field: every line stays exactly on its loop, and its light is added in full
  U.tor = []; O.tor = [];
  { const {lg, pg} = G, pgeo = dotGeo({pos:[pg.attributes.position.array, 3], td:[pg.attributes.td.array, 1], tu:[pg.attributes.tu.array, 1], ln:[pg.attributes.ln.array, 1], w:[pg.attributes.w.array, 1]}, pg.attributes.td.count);
    const td = attribute('td', 'float'), tu = attribute('tu', 'float'), ln = attribute('ln', 'float'), w = attribute('w', 'float'), pos = attribute('pos', 'vec3'), jit = fract(ln.mul(.618)).mul(.015);
    for(let i=0;i<7;i++){ const mk = () => ({ph:f1(0), hi:f1(0), off:f1(.16), pulse:f1(0), dir:v2(1, 0), pr:f1(1)}), ul = mk(), up = mk(), g = new T.Group(); U.tor.push([ul, up]);
      const vd = varyingProperty('float', 'vLd'), vu = varyingProperty('float', 'vLu'), vw = varyingProperty('float', 'vLw'), L = P.torL(ul);
      const ls = new T.LineSegments(lg, mat(BL.torus, Fn(() => { vd.assign(td.add(jit)); vu.assign(tu.add(jit)); vw.assign(w); return clip(positionGeometry); })(), L.torLine(vd, vu, vw)));
      const A = P.pearls(up), D = P.torP({}), va = varyingProperty('float', 'vQa'), vx = varyingProperty('float', 'vQx'), vk = varyingProperty('float', 'vQk'), vp = varyingProperty('vec2', 'vQp'), u = up;
      const vert = Fn(() => { const xd = A.ag(td.add(jit)).toVar(), xu = A.ag(tu.add(jit)).toVar(), hd = u.dir.x.mul(exp(xd.mul(xd).mul(-16000))).toVar(), hu = u.dir.y.mul(exp(xu.mul(xu).mul(-16000))).toVar(), pd = u.dir.x.mul(A.pearls(xd)).toVar(), pu = u.dir.y.mul(A.pearls(xu)).toVar();
        const head = hd.add(hu).toVar(), pe = pd.add(pu).toVar(), ax = step(1.5, w).toVar(); vp.assign(corner.add(.5)); va.assign(u.pulse.mul(head.add(pe.mul(.7))).mul(select(ax.greaterThan(.5), .45, w)).mul(u.hi)); vx.assign(select(hd.add(pd).greaterThanEqual(hu.add(pu)), xd, xu)); vk.assign(head.div(head.add(pe).add(1e-4)));
        const size = mix(min(pe, 1).mul(2.6).add(1.4), min(head, 1).mul(11).add(2), vk).mul(min(w, 1).mul(.5).add(.5)).mul(ax.mul(1.5).add(1)).mul(u.pr);
        return select(va.lessThanEqual(.006), OUT, quadAt(clip(pos), max(size, 1))); });
      const ps = new T.Mesh(pgeo, mat(BL.torus, vert(), D.torPoint(va, vx, vk, vp)));
      ls.renderOrder = ps.renderOrder = 7; ls.frustumCulled = ps.frustumCulled = false; g.add(ls, ps); g.rotation.y = i*.61; scene.add(g); O.tor.push(g); } }
  return {U, O};
}

const put = (node, v) => { if(!node) return; if(node.array){ v.forEach((x, i) => { if(typeof x === 'number') node.array[i] = x; else node.array[i].fromArray(x); }); return; } if(Array.isArray(v)) node.value.fromArray(v); else if(v !== null) node.value = v; };
export const setU = (u, o) => { for(const k in o) if(u[k]) put(u[k], o[k]); };
// the exact state of the site at one moment (ref.cjs): the same values, the same places
export function apply({U, O}, st){
  const s = st.state, M = (o, e) => { o.matrixAutoUpdate = false; o.matrix.fromArray(e.mw); o.matrixWorldNeedsUpdate = true; }, vis = (o, n) => { o.visible = s[n].vis && !st.off.some(q => q === n); };
  setU(U.bg, s.bg.u);
  for(let i=0;i<3;i++){ setU(U.hila[i], s['hila'+i].u); for(const m of [O.hila[i*2], O.hila[i*2+1]]){ M(m, s['hila'+i]); vis(m, 'hila'+i); } }
  setU(U.env, s.hilaEnv.u); O.env.forEach(m => { M(m, s.hilaEnv); vis(m, 'hilaEnv'); });
  for(const n of ['vol','vcol','tubes','spiral','chak','meridians','fountain']){ setU(U[n], s[n].u); M(O[n], s[n]); vis(O[n], n); }
  setU(U.merPts, s.merPts.u); M(O.merPts, s.meridians); O.merPts.visible = O.meridians.visible && s.merPts.vis; M(O.spokes, s.spokes); vis(O.spokes, 'spokes'); U.spokes.op.value = s.spokes.op;
  for(let i=0;i<7;i++){ setU(U.tor[i][0], s['tor'+i].u); setU(U.tor[i][1], s['torP'+i].u); M(O.tor[i], s['tor'+i]); vis(O.tor[i], 'tor'+i); }
}

// as on the site: a finer shape for what is large on the screen. px: pixels per unit of length at distance 1, d: how far the eye is
export function lod(O, px, d, a = [.98, 1.04, 1.1]){ a.forEach((r, i) => { const s = r*px/d, g = O.lod.SPHS[s < 80 ? 0 : s < 440 ? 1 : 2]; O.hila[i*2].geometry = O.hila[i*2+1].geometry = g; }); const e = O.lod.ENVS[a[1]*px/d < 260 ? 0 : 1]; O.env.forEach(m => m.geometry = e); }
// the bright look adds the light of points and lines in full (a+b), the deep look lays it softly (1-(1-a)(1-b)). Beams and the torus are always added in full
export function lightBlend(root, on){ root.traverse(o => { const m = o.material; if(!m || m.blending !== T.CustomBlending) return; if(m.userData.soft === undefined) m.userData.soft = m.blendDst === T.OneMinusSrcColorFactor; if(m.userData.soft) m.blendDst = on ? T.OneFactor : T.OneMinusSrcColorFactor; }); }
