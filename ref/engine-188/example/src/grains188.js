// Grains of light that the graphics card itself moves, every one of them, in every frame. They run on the paths of today and in the same directions:
// the golden egg: from the top, down on the outside (only the bright heads of today go up along the axis); the channels: along the skin, with the wave of light.
import * as T from 'three/webgpu';
import { Fn, If, vec2, vec3, vec4, float, uniform, uniformArray, attribute, varyingProperty, instancedArray, instanceIndex, texture, cameraPosition, screenSize, fract, exp, pow, sin, cos, abs, max, min, mix, smoothstep, normalize, cross, dot, length, select, sqrt, sub, mul, hash, int, ivec2, textureLoad } from 'three/tsl';
import { G, BL, mat, common as C, make, dotGeo, corner, quadAt, clip, world, viewZ, fcoord } from './base.js';
const {f1} = make, TAU = Math.PI*2, OUT = vec4(2, 2, 2, 1);
const rnd = (s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; })(188);
const gauss = () => Math.sqrt(-2*Math.log(1-rnd()))*Math.cos(TAU*rnd());
export const EGG_N = 160000, MER_N = 60000;
// the bright grains first: the glow needs only them, and draws only the first part of the list
const sorted = (N, st, sd, key) => { const id = Array.from({length:N}, (_, i) => i), k = id.map(i => key(sd[i*4], sd[i*4+1], sd[i*4+2], sd[i*4+3])); id.sort((a, b) => k[b]-k[a]); return [st, sd].map(a => { const o = new Float32Array(a.length); id.forEach((j, i) => o.set(a.subarray(j*4, j*4+4), i*4)); return o; }); };
// how far the look at this grain passes from the axis, for grains between the eye and the axis: there they fade, so the vortex and the body stay clear
const clear = Fn(([p, a, b]) => { const D = p.sub(cameraPosition).toVar(), d = abs(cameraPosition.x.mul(D.z).sub(cameraPosition.z.mul(D.x))).div(max(length(D.xz), 1e-3)), near = smoothstep(-.02, .12, dot(p.xz, cameraPosition.xz).div(max(length(cameraPosition.xz), 1e-3))); return mix(1, smoothstep(a, b, d), near); }).setLayout({name:'clearOfAxis', type:'float', inputs:[{name:'p', type:'vec3'}, {name:'a', type:'float'}, {name:'b', type:'float'}]});

// a grain in motion: a short streak from where it is back to where it was a moment ago, bright at the head. al: 0 at the tail .. 1 at the head, ac: across
const streak = (vq, c0, c1, w) => { const a = c0.xy.div(c0.w).mul(screenSize).mul(.5).toVar(), b = c1.xy.div(c1.w).mul(screenSize).mul(.5).toVar(), d = a.sub(b).toVar(), L = min(length(d), 90).toVar(), t = select(L.greaterThan(.01), d.div(max(length(d), 1e-4)), vec2(1, 0)).toVar(), n = vec2(t.y.negate(), t.x), W = L.add(w).toVar();
  vq.assign(vec3(corner.x.add(.5), corner.y.mul(2), L.div(W))); const o = a.add(t.mul(corner.x.mul(W).sub(L.mul(.5)))).add(n.mul(corner.y).mul(w)); return vec4(o.div(screenSize).mul(2).mul(c0.w), c0.z, c0.w); };
const streakLight = vq => { const r = sub(1, vq.z), x = vq.x, head = smoothstep(1, sub(1, r.mul(.5).add(1e-3)), x), tail = mix(1, pow(x, 1.7), vq.z); return exp(vq.y.mul(vq.y).mul(-3.4)).mul(sub(1, smoothstep(.7, 1, abs(vq.y)))).mul(head).mul(smoothstep(0, r.mul(.5).add(1e-3), x)).mul(tail); };

export function addEggGrains(scene, S, at){
  const N = EGG_N, u = S.U.fountain, dt = f1(0), amt = f1(1), st = new Float32Array(N*4), sd = new Float32Array(N*4), lon = [...new Set(at.fountain.position.filter((_, i) => i%3 === 0))];
  for(let i=0;i<N;i++){ const near = rnd() < .62, ph = near ? lon[Math.floor(rnd()*lon.length)] + gauss()*.035 : rnd()*TAU, y = 1-2*rnd(), s = Math.sqrt(1-y*y); st.set([s*Math.cos(ph), y, s*Math.sin(ph), rnd()], i*4);
    sd.set([.05 + .05*rnd(), 1 + gauss()*.012 + (rnd() < .12 ? gauss()*.045 : 0), Math.pow(rnd(), 3), rnd()], i*4); }
  const [st1, sd1] = sorted(N, st, sd, (x, y, z) => z), pos = instancedArray(st1, 'vec4'), vel = instancedArray(N, 'vec4'), seed = instancedArray(sd1, 'vec4');
  const step = Fn(() => { const q = pos.element(instanceIndex), z = seed.element(instanceIndex), n = q.xyz.toVar(), s = sqrt(max(n.y.mul(n.y).oneMinus(), 1e-4)).toVar();
    const down = vec3(n.x.mul(n.y).div(s), s.negate(), n.z.mul(n.y).div(s));                                            // the way of today: over the outside of the egg, from the top to the bottom
    const w1 = cross(n, C.snoise(n.mul(2.4).add(vec3(0, u.time.mul(.1), 0))).yzw), w2 = cross(n, C.snoise(n.mul(6.5).add(vec3(u.time.mul(.05), u.time.mul(.16), 3))).yzw);
    const v = down.mul(z.x.mul(Math.PI/.78)).add(w1.mul(.050).add(w2.mul(.016)).mul(s)).toVar(); n.assign(normalize(n.add(v.mul(dt))));
    const a = q.w.add(dt.mul(.11)).toVar();
    If(n.y.lessThan(-.992), () => { const ph = hash(instanceIndex.toFloat().add(fract(u.time).mul(977))).mul(TAU), r = z.w.mul(.09).add(.03); n.assign(normalize(vec3(cos(ph).mul(r), 1, sin(ph).mul(r)))); });
    vel.element(instanceIndex).assign(vec4(v, C.snoise(n.mul(1.7).add(vec3(0, u.time.mul(.17), 0))).x.mul(.5).add(.62))); pos.element(instanceIndex).assign(vec4(n, fract(a))); })().compute(N);
  const P = pos.toAttribute(), Z = seed.toAttribute(), va = varyingProperty('float', 'vGa'), vb = varyingProperty('float', 'vGb'), vh = varyingProperty('float', 'vGh'), vq = varyingProperty('vec3', 'vGp'), Q = vel.toAttribute(), place = n => n.mul(vec3(u.a.mul(n.y.mul(G.EGG).add(1)), u.b, u.a.mul(n.y.mul(G.EGG).add(1)))).mul(Z.y);
  const vert = Fn(() => { const n = P.xyz.toVar(), p = place(n).toVar(), back = place(normalize(n.sub(Q.xyz.mul(mix(.10, .30, Z.w))))).toVar(), sn = sqrt(max(n.y.mul(n.y).oneMinus(), 0)), w = world(p).xyz.toVar();
    const fc = dot(n, normalize(cameraPosition.sub(w))), sp = pow(sin(P.w.mul(TAU).add(Z.w.mul(40))).mul(.5).add(.5), 6), s = C.psize(mix(.0030, .0080, Z.z).mul(u.ps).div(viewZ(p)), u.pr, 18).toVar(); vb.assign(s.z);
    vh.assign(sp.mul(.6).add(Z.z.mul(.4))); const far = smoothstep(.9, 3.6, length(cameraPosition)).toVar(), lit = Q.w;
    va.assign(s.y.mul(sn.mul(.85).add(.08)).mul(mix(mix(.004, .014, far), 1.1, Z.z.mul(Z.z).mul(Z.z).mul(Z.z).mul(mix(.8, .86, far))).add(sp.mul(mix(.06, .10, far)).mul(Z.z.add(.25)))).mul(lit).mul(mix(.22, 1, abs(fc))).mul(mix(.45, 1, smoothstep(-.5, .4, fc))).mul(clear(w, .10, .52)));
    return select(p.x.greaterThan(u.cutc.mul(u.a)).and(p.z.greaterThan(u.cutc.mul(u.a))).or(va.lessThan(.004)), OUT, streak(vq, clip(p), clip(back), s.x.mul(1.15))); });
  const m = mat(BL.screen, vert(), Fn(() => C.light(mix(vec3(1, .55, .09), vec3(1, .84, .44), vh).mul(streakLight(vq)).mul(va).mul(u.hi).mul(amt), 97, fcoord))());
  const o = new T.Mesh(dotGeo({}, N), m); o.renderOrder = 5; o.frustumCulled = false; scene.add(o); S.O.eggGrains = o; return {o, step, dt, amt}; }

export function addMeridianGrains(scene, S, dist){
  const N = MER_N, u = S.U.merPts, dt = f1(0), amt = f1(1), M = 256, lines = G.merLines, K = lines.length, A = new Float32Array(M*K*4), B = new Float32Array(M*K*4), len = [];
  const f = (x, y, z) => G.skinJ(x, y+.88, z), e = .003;
  lines.forEach((L, j) => { const c = [0]; for(let i=1;i<L.length;i++) c.push(c[i-1] + Math.hypot(L[i][0]-L[i-1][0], L[i][1]-L[i-1][1], L[i][2]-L[i-1][2])); const tot = c[c.length-1]; len.push(tot); let k = 0;
    for(let i=0;i<M;i++){ const s = tot*i/(M-1); while(k < L.length-2 && c[k+1] < s) k++; const w = (s-c[k])/Math.max(c[k+1]-c[k], 1e-6), p = [0,1,2].map(q => L[k][q]+(L[k+1][q]-L[k][q])*w), n = [f(p[0]+e,p[1],p[2])-f(p[0]-e,p[1],p[2]), f(p[0],p[1]+e,p[2])-f(p[0],p[1]-e,p[2]), f(p[0],p[1],p[2]+e)-f(p[0],p[1],p[2]-e)], h = Math.hypot(...n) || 1;
      A.set([...p, s], (j*M+i)*4); B.set([n[0]/h, n[1]/h, n[2]/h, 0], (j*M+i)*4); } });
  const tex = D => { const t = new T.DataTexture(D, M, K, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; }, tA = tex(A), tB = tex(B), LEN = uniformArray(len, 'float'), PH = uniformArray(lines.map((_, j) => j%6*.37 + (j%6%2)*.21 + (j >= 6 ? .22 : 0)), 'float');
  const all = len.reduce((a, b) => a+b, 0), st = new Float32Array(N*4), sd = new Float32Array(N*4); let i = 0;
  lines.forEach((_, j) => { const n = j === K-1 ? N-i : Math.round(N*len[j]/all); for(let q=0;q<n && i<N;q++, i++){ st.set([0, -99, 0, rnd()*len[j]], i*4); sd.set([j, rnd(), Math.pow(rnd(), 2.2), rnd()], i*4); } });
  const [st1, sd1] = sorted(N, st, sd, (x, y, z, w) => (1-.7*z)*(.25+.52*w*w)), pos = instancedArray(st1, 'vec4'), vel = instancedArray(N, 'vec4'), seed = instancedArray(sd1, 'vec4');
  const at2 = (t, j, x) => { const i0 = x.floor(), a = textureLoad(t, ivec2(int(i0), int(j))), b = textureLoad(t, ivec2(int(min(i0.add(1), M-1)), int(j))); return mix(a, b, x.sub(i0)); };
  const step = Fn(() => { const q = pos.element(instanceIndex), z = seed.element(instanceIndex), L = LEN.element(int(z.x)).toVar(), s = q.w.add(dt.mul(.42/2.6).mul(z.y.mul(.16).add(.92))).toVar();      // with the wave of light: the same speed, the same direction
    s.assign(select(s.greaterThan(L), s.sub(L), s)); const x = s.div(L).mul(M-1).toVar(), a = at2(tA, z.x, x).toVar(), n = normalize(at2(tB, z.x, x).xyz).toVar(), t = normalize(at2(tA, z.x, min(x.add(1.5), M-1)).xyz.sub(at2(tA, z.x, max(x.sub(1.5), 0)).xyz).add(1e-5)).toVar(), b = cross(t, n);
    const R = mix(.0009, .0085, z.z).toVar(), an = z.w.mul(TAU).add(s.mul(46)).sub(u.time.mul(mix(3.2, 1.1, z.z))).toVar(), wob = C.snoise(a.xyz.mul(26).add(vec3(z.w.mul(7), u.time.mul(.35), 0))).toVar();
    const p = a.xyz.add(b.mul(cos(an).mul(R)).add(n.mul(sin(an).mul(R)))).add(wob.yzw.mul(R).mul(.10)).toVar();
    const d = dist(vec3(p.x, p.y.add(.88), p.z)).toVar(); p.addAssign(n.mul(max(sub(mix(.0010, .0030, z.y), d), 0)));      // the skin itself pushes the grain out, so it glides over the real body
    vel.element(instanceIndex).assign(vec4(t, 0)); pos.element(instanceIndex).assign(vec4(p, s)); })().compute(N);
  const P = pos.toAttribute(), Z = seed.toAttribute(), va = varyingProperty('float', 'vNa'), vb = varyingProperty('float', 'vNb'), vq = varyingProperty('vec3', 'vNp'), Q = vel.toAttribute(), vh = varyingProperty('float', 'vNh');
  const vert = Fn(() => { const p = P.xyz.toVar(), g = fract(u.time.mul(.42).sub(P.w.mul(2.6)).add(PH.element(int(Z.x)))), h = exp(pow(abs(g.sub(.5)).mul(4.2), 2).negate()).toVar(), tw = pow(sin(u.time.mul(Z.y.mul(4).add(2)).add(Z.w.mul(40))).mul(.5).add(.5), 3);
    const s = C.psize(mix(.0011, .0024, Z.y.mul(Z.w)).mul(h.mul(.7).add(.6)).mul(u.ps).div(viewZ(p)), u.pr, 14).toVar(); vb.assign(s.z); vh.assign(h.mul(sub(1, Z.z)));
    va.assign(h.mul(.92).add(.035).mul(sub(1, Z.z.mul(.70))).mul(mix(.10, .62, Z.w.mul(Z.w)).add(tw.mul(.30))).mul(s.y).mul(sub(1, smoothstep(.60, .65, p.y).mul(smoothstep(-.03, .03, p.z))))); return select(va.lessThan(.004), OUT, streak(vq, clip(p), clip(p.sub(Q.xyz.mul(mix(.003, .013, Z.y)))), s.x.mul(1.15))); });
  const m = mat(BL.screen, vert(), Fn(() => C.light(mix(vec3(.12, .55, 1), vec3(.62, .95, 1), vh).mul(streakLight(vq)).mul(va).mul(u.vis).mul(u.fl).mul(u.op).mul(amt), 83, fcoord))());
  const o = new T.Mesh(dotGeo({}, N), m); o.renderOrder = 22; o.frustumCulled = false; scene.add(o); S.O.merGrains = o; return {o, step, dt, amt}; }
