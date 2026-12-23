// A gentle glow around the sources of light only (the vortex, the chakras, the grains). It is worked out in a picture of its own, at half the size, with no ceiling on the light,
// and only then added. The figure hides what is behind it. The torus and the lines on the envelopes are not part of it, so they stay sharp. Only on a computer.
import * as T from 'three/webgpu';
import { Fn, If, Loop, Break, vec3, vec4, float, uniform, texture, varyingProperty, positionGeometry, cameraPosition, normalize, max, min } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { BL, mat, world, clipW } from './base.js';
const LAYER = 3;
export function addGlow(R, scene, S, dist){
  const rt = new T.RenderTarget(8, 8, {type:T.HalfFloatType, depthBuffer:false}), u = S.U.vol, vW = varyingProperty('vec3', 'vWo'), strength = uniform(.30);
  const hide = Fn(() => { const ro = cameraPosition.sub(u.off).toVar(), rd = normalize(vW.sub(cameraPosition)).toVar(), iv = vec3(1).div(rd), a = u.B.negate().sub(ro).mul(iv), b = u.B.sub(ro).mul(iv), lo = min(a, b), hi = max(a, b), t = max(max(max(lo.x, lo.y), lo.z), 0).toVar(), t1 = min(min(hi.x, hi.y), hi.z).toVar(), hit = float(0).toVar();
    Loop(56, () => { If(t.greaterThan(t1), () => { Break(); }); const p = ro.add(rd.mul(t)), h = dist(vec3(p.x, p.y.add(.88), p.z)).toVar(); If(h.lessThan(.002), () => { hit.assign(1); Break(); }); t.addAssign(max(h, .002)); });
    return vec4(0, 0, 0, hit.mul(u.fig).mul(u.figOn)); });
  const o = new T.Mesh(S.O.vol.geometry, mat(BL.over, Fn(() => { const w = world(positionGeometry).toVar(); vW.assign(w.xyz); return clipW(w); })(), hide(), {side:T.BackSide})); o.renderOrder = 10; o.frustumCulled = false; o.layers.set(LAYER); scene.add(o);
  for(const k of ['vcol','tubes','spiral','chak','merPts','fountain','eggGrains','merGrains']) S.O[k].layers.enable(LAYER);
  const b = bloom(texture(rt.texture), 1, .38, 0), m = new T.NodeMaterial(); Object.assign(m, {transparent:true, depthTest:false, depthWrite:false, blending:T.CustomBlending, blendSrc:T.OneFactor, blendDst:T.OneMinusSrcColorFactor}); m.fragmentNode = vec4(b.rgb.mul(strength).clamp(0, 1), 0); const Q = new T.QuadMesh(m), sz = new T.Vector2(), black = new T.Color(0), old = new T.Color();
  // the points are measured in pixels of the picture they are drawn into: here half as many
  return {strength, render(cam){ R.getDrawingBufferSize(sz); rt.setSize(Math.max(1, sz.x >> 1), Math.max(1, sz.y >> 1)); const ks = ['spiral','chak','merPts','fountain'].map(k => S.U[k]), v = ks.map(q => [q.ps.value, q.pr.value]), gr = ['eggGrains','merGrains'].map(k => S.O[k].geometry), gn = gr.map(g => g.instanceCount), mask = cam.layers.mask, al = R.getClearAlpha(), ac = R.autoClear, ts = R.getScissorTest(); R.getClearColor(old);
    ks.forEach((q, i) => { q.ps.value = v[i][0]/2; q.pr.value = v[i][1]/2; }); gr.forEach((g, i) => { g.instanceCount = Math.round(gn[i]*[.22, .45][i]); }); cam.layers.set(LAYER); R.setScissorTest(false); R.setClearColor(black, 0); R.autoClear = true; R.setRenderTarget(rt); R.render(scene, cam); R.setRenderTarget(null); cam.layers.mask = mask; gr.forEach((g, i) => { g.instanceCount = gn[i]; }); ks.forEach((q, i) => { q.ps.value = v[i][0]; q.pr.value = v[i][1]; });
    R.setClearColor(old, al); R.setScissorTest(ts); R.autoClear = false; Q.render(R); R.autoClear = ac; }}; }
