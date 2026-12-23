#!/usr/bin/env node
const { args, open, fail, fs } = require('./common.cjs');
const o = args(`node dump-materials.cjs <page> --scene <js expression> [--out dump.json] [--ready <js>] [--hash dbg] [--attributes]
Reads every ShaderMaterial of a running WebGL page: the GLSL exactly as it runs (after all template strings), its uniforms with their values, blending, order.
--scene  an expression that gives the THREE.Scene, e.g. "window.app.scene". If the page keeps it private, add one debug line to a COPY of the page.`);
(async () => {
  if (!o.scene) throw new Error('--scene is missing'); o.and = o.scene; const { b, p } = await open(o, 'gl'); await p.waitForTimeout(500);
  const r = await p.evaluate(([S, withAttr]) => {
    const scene = (0, eval)(S), out = {}, seen = new Map(), val = v => v == null ? null : v.isTexture ? { texture: [v.image && v.image.width, v.image && v.image.height, v.image && v.image.depth], format: v.format, type: v.type } : v.toArray ? v.toArray() : Array.isArray(v) || ArrayBuffer.isView(v) ? [...v].map(val) : typeof v === 'object' ? '[object]' : v;
    const kind = v => v == null ? 'null' : v.isColor ? 'color' : v.isVector2 ? 'vec2' : v.isVector3 ? 'vec3' : v.isVector4 || v.isQuaternion ? 'vec4' : v.isMatrix3 ? 'mat3' : v.isMatrix4 ? 'mat4' : v.isTexture ? 'texture' : Array.isArray(v) || ArrayBuffer.isView(v) ? kind(v[0]) + '[' + v.length + ']' : typeof v === 'boolean' ? 'bool' : 'float';
    scene.traverse(x => { for (const m of [].concat(x.material || [])) { if (!m.isShaderMaterial) continue; const id = m.vertexShader + '\u0000' + m.fragmentShader + '\u0000' + JSON.stringify(m.defines || {}); let n = seen.get(id);
      if (!n) { n = (m.name || x.name || x.type.toLowerCase() + (seen.size + 1)).replace(/\W+/g, '_'); while (out[n]) n += '_'; seen.set(id, n);
        out[n] = { type: m.type, vs: m.vertexShader, fs: m.fragmentShader, defines: m.defines || {}, uniforms: Object.fromEntries(Object.entries(m.uniforms).map(([k, u]) => [k, { kind: kind(u.value), value: val(u.value) }])), blending: { mode: m.blending, src: m.blendSrc, dst: m.blendDst, srcAlpha: m.blendSrcAlpha, dstAlpha: m.blendDstAlpha, premultiplied: m.premultipliedAlpha }, transparent: m.transparent, depthTest: m.depthTest, depthWrite: m.depthWrite, side: m.side, used: [] }; }
      const g = x.geometry, at = g ? Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, withAttr ? { size: a.itemSize, array: [...a.array] } : { size: a.itemSize, count: a.count }])) : {};
      out[n].used.push({ object: x.type, name: x.name, order: x.renderOrder, visible: x.visible, attributes: at }); } });
    return out; }, [o.scene, !!o.attributes]);
  fs.writeFileSync(o.out || 'dump.json', JSON.stringify(r, null, 1)); for (const [n, m] of Object.entries(r)) console.log(n.padEnd(18), 'vs', String(m.vs.length).padStart(6), ' fs', String(m.fs.length).padStart(6), ' uniforms', Object.keys(m.uniforms).length, ' used by', m.used.map(u => u.object).join(', '));
  if (!Object.keys(r).length) console.log('no ShaderMaterial was found: is the scene drawn at this moment? built-in materials (MeshStandardMaterial and the like) need no conversion, WebGPURenderer draws them by itself'); await b.close(); process.exit(0);
})().catch(fail);
