// The figure in the new look, on the same place in the scene and with the same values as the old one
import * as T from 'three/webgpu';
import { Fn, vec3, texture3D, varyingProperty, positionGeometry, cameraPosition, abs, vec4, uniform } from 'three/tsl';
import { G, BL, mat, world, clipW, fcoord } from './base.js'; import { sampler } from './body3d.js'; import * as P from '../gen/parts.js';
// for every small cell around the skin: how near a channel is, as the length of a vector, and at which moment the wave of light passes there, as its direction.
// A vector fades smoothly where the paths bend or meet; the moment itself would jump there and draw thin false lines. Two channels that run side by side have a place each.
export function channelMap(){ const h = .008, lo = [0, .0, -.16], N = [54, 226, 42], n3 = N[0]*N[1]*N[2], D = new Float32Array(n3*4);
  G.merLines.slice(0, 6).forEach((line, j) => { const near = new Float32Array(n3).fill(9), when = new Float32Array(n3); let s = 0, last = null; const ph = j*.37 + (j%2)*.21, pts = []; line.forEach(p => { if(last){ const d = Math.hypot(p[0]-last[0], p[1]-last[1], p[2]-last[2]), n = Math.max(1, Math.ceil(d/.004)); for(let i=1;i<=n;i++) pts.push([last[0]+(p[0]-last[0])*i/n, last[1]+(p[1]-last[1])*i/n+.88, last[2]+(p[2]-last[2])*i/n, s+d*i/n]); s += d; } last = p; });
    for(const [x, y, z, q] of pts){ const c = [x, y, z].map((v, k) => Math.floor((v-lo[k])/h)); for(let k=-6;k<=6;k++) for(let b=-6;b<=6;b++) for(let a=-6;a<=6;a++){ const i = c[0]+a, jj = c[1]+b, kk = c[2]+k; if(i<0||jj<0||kk<0||i>=N[0]||jj>=N[1]||kk>=N[2]) continue;
      const id = i+N[0]*(jj+N[1]*kk), d = Math.hypot(lo[0]+(i+.5)*h-x, lo[1]+(jj+.5)*h-y, lo[2]+(kk+.5)*h-z); if(d < near[id]){ near[id] = d; when[id] = ph - q*2.6; } } }
    for(let i=0;i<n3;i++) if(near[i] < .05){ const w = Math.exp(-near[i]*near[i]*1400), t = when[i]*2*Math.PI, o = i*4+(j%2)*2; D[o] += w*Math.cos(t); D[o+1] += w*Math.sin(t); } });
  const H = new Uint16Array(D.length); for(let i=0;i<D.length;i++) H[i] = T.DataUtils.toHalfFloat(D[i]); const t = new T.Data3DTexture(H, ...N); t.format = T.RGBAFormat; t.type = T.HalfFloatType; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; t.userData = {lo, h, N}; return t; }
export function addFigure188(scene, S, bake){
  const dist = sampler(bake.tex), cm = channelMap(), {lo, h, N} = cm.userData, tex = texture3D(cm), mer = uniform(1);
  const chanAt = Fn(([w]) => { const u = vec3(abs(w.x), w.y, w.z).sub(vec3(...lo)).div(vec3(...N).mul(h)); return tex.sample(u.clamp(0, 1)).level(0); }).setLayout({name:'chanAt', type:'vec4', inputs:[{name:'w', type:'vec3'}]});
  const F = P.figure188({...S.U.vol, tim:S.U.vol.time, dist, chanAt, mer}), vW = varyingProperty('vec3', 'vWg');
  const m = mat(BL.over, Fn(() => { const w = world(positionGeometry).toVar(); vW.assign(w.xyz); return clipW(w); })(), F.figureColor188(vW, cameraPosition, fcoord), {side:T.BackSide});
  const o = new T.Mesh(S.O.vol.geometry, m); o.renderOrder = 10; o.frustumCulled = false; scene.add(o); S.O.vol188 = o; S.U.mer188 = mer; S.dist = dist; return o; }
