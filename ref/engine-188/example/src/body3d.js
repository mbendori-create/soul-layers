// The shape of the body as three small 3D pictures of distances (the whole body, the head, the hand), worked out once on the graphics card from the exact shape.
// Reading a distance from them costs one look instead of about a hundred formulas, so there is time for real soft shadows, light inside the skin and more.
import * as T from 'three/webgpu';
import { Fn, If, vec2, vec3, vec4, float, uniform, uv, texture3D, clamp, length, max, abs, step } from 'three/tsl';
import * as P from '../gen/parts.js';
export const BOX = [ {n:'body', lo:[0,-.04,-.21], hi:[.46,1.80,.225], h:.0031}, {n:'head', lo:[0,1.455,-.12], hi:[.096,1.765,.128], h:.00125}, {n:'hand', lo:[.262,.66,-.004], hi:[.394,.86,.084], h:.00125} ];
const N = BOX.map(b => [0,1,2].map(i => Math.ceil((b.hi[i]-b.lo[i])/b.h))), Z = N[0][2]+1, ATLAS = [N[0][0], N[0][1], Z+Math.max(N[1][2], N[2][2])], OFF = [[0,0,0], [0,0,Z], [0,N[1][1]+1,Z]];
// All three lie in ONE 3D picture, so that a look is a single read: with three pictures the preparation of the drawing took minutes on WebGPU here, with one a few seconds
export function bakeBody(R){
  const F = P.figure({brf:float(0)}), t0 = performance.now(), old = R.getRenderTarget(), rt = new T.RenderTarget3D(...ATLAS, {format:T.RedFormat, type:T.HalfFloatType, depthBuffer:false, minFilter:T.LinearFilter, magFilter:T.LinearFilter, generateMipmaps:false}), z = uniform(0), m = new T.NodeMaterial();
  m.depthTest = m.depthWrite = false; m.blending = T.NoBlending;
  m.fragmentNode = Fn(() => { const a = vec3(uv().x.mul(ATLAS[0]), uv().y.mul(ATLAS[1]), z).toVar(), i = vec3(0).toVar(), lo = vec3(...BOX[0].lo).toVar(), h = vec3(...cell(0)).toVar(), on = float(1).toVar();
    If(z.greaterThan(Z), () => { lo.assign(vec3(...BOX[1].lo)); h.assign(vec3(...cell(1))); i.assign(vec3(...OFF[1])); on.assign(a.x.lessThan(N[1][0]).select(1, 0));
      If(a.y.greaterThan(OFF[2][1]), () => { lo.assign(vec3(...BOX[2].lo)); h.assign(vec3(...cell(2))); i.assign(vec3(...OFF[2])); on.assign(a.x.lessThan(N[2][0]).and(a.y.lessThan(OFF[2][1]+N[2][1])).and(z.lessThan(Z+N[2][2])).select(1, 0)); }); });
    const d = float(1).toVar(); If(on.greaterThan(.5), () => { d.assign(F.bodyD(a.sub(i).mul(h).add(lo))); }); return vec4(d, 0, 0, 1); })();
  const Q = new T.QuadMesh(m); for(let k=0;k<ATLAS[2];k++){ z.value = k+.5; R.setRenderTarget(rt, k); Q.render(R); } m.dispose(); R.setRenderTarget(old); return {tex:rt.texture, cells:ATLAS[0]*ATLAS[1]*ATLAS[2], ms:performance.now()-t0}; }
const cell = i => [0,1,2].map(j => (BOX[i].hi[j]-BOX[i].lo[j])/N[i][j]);
// dist(p): the distance from the point p (feet at y=0) to the skin; outside the picture the way to its edge is added
export function sampler(tex){ const t = texture3D(tex);
  // no branches: 17 copies of a branch here are what made the preparation of the drawing so long
  return Fn(([w]) => { const p = vec3(abs(w.x), w.y, w.z).toVar(), c = clamp(p, vec3(...BOX[0].lo), vec3(...BOX[0].hi)).toVar(), A = i => { const b = BOX[i], m = b.lo.map((x, j) => (x+b.hi[j])/2), r = b.lo.map((x, j) => (b.hi[j]-x)/2-.003); if(!b.lo[0]){ m[0] = 0; r[0] = b.hi[0]-.003; } const q = abs(p.sub(vec3(...m))).sub(vec3(...r)); return step(max(max(q.x, q.y), q.z), 0); };
    const a = A(1).toVar(), e = A(2).toVar(), pick = f => vec3(...f(0)).add(vec3(...f(1).map((x, j) => x-f(0)[j])).mul(a)).add(vec3(...f(2).map((x, j) => x-f(0)[j])).mul(e)), k = i => cell(i).map(x => 1/x);
    // lo*k is taken along with k, so that every number is picked once
    return t.sample(clamp(c.mul(pick(k)).sub(pick(i => BOX[i].lo.map((x, j) => x*k(i)[j]))), vec3(.5), pick(i => N[i]).sub(.5)).add(pick(i => OFF[i])).div(vec3(...ATLAS))).level(0).r.add(length(p.sub(c))); }).setLayout({name:'dist', type:'float', inputs:[{name:'w', type:'vec3'}]}); }
