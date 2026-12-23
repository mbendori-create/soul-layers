#!/usr/bin/env node
// GLSL of ShaderMaterials -> a module of node materials in TSL. Runs in a folder where three (0.18x) is installed.
//   node glsl2tsl.mjs dump.json out.js [only,these,materials]       a dump made by dump-materials.cjs
//   node glsl2tsl.mjs one.glsl out.js                               a library of functions only
// It starts from three's own transpiler and adds what it does not do: the entry points, uniforms, varyings, points, name clashes, arrays, and warnings for what TSL can not express.
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { pathToFileURL } from 'url';
const req = createRequire(path.join(process.cwd(), 'x.js')), load = async m => { try { return await import(pathToFileURL(req.resolve(m)).href); } catch (e) { console.error(`three is not installed here (${m}): npm i three\n${e.message}`); process.exit(3); } };
const J = 'three/examples/jsm/transpiler/', { default: Transpiler } = await load(J + 'Transpiler.js'), { default: GLSLDecoder } = await load(J + 'GLSLDecoder.js'), { default: TSLEncoder } = await load(J + 'TSLEncoder.js');
// the names must come from the same copy of three/tsl that the transpiler uses
const TSL = await load('three/tsl');

const TYPES = 'void|bool|int|uint|float|[biu]?vec[234]|mat[234]';
const GLSL = new Set(('if else for while do return discard break continue const in out inout struct void true false highp mediump lowp precision uniform varying attribute flat bool int uint float vec2 vec3 vec4 ivec2 ivec3 ivec4 uvec2 uvec3 uvec4 bvec2 bvec3 bvec4 mat2 mat3 mat4 sampler2D sampler3D samplerCube ' +
  'radians degrees sin cos tan asin acos atan sinh cosh tanh pow exp log exp2 log2 sqrt inversesqrt abs sign floor trunc round ceil fract mod min max clamp mix step smoothstep length distance dot cross normalize faceforward reflect refract determinant transpose inverse dFdx dFdy fwidth ' +
  'texture texture2D texture3D textureCube textureLod textureGrad texelFetch lessThan greaterThan lessThanEqual greaterThanEqual equal notEqual any all not matrixCompMult cameraPosition').split(' '));
const JS = new Set('new var let class function this delete typeof export import with yield await null undefined arguments eval try catch throw default case switch enum static super extends NaN Infinity'.split(' '));
const GIVEN = { position: 'position_', normal: 'normal_', uv: 'uv_', color: 'color_', modelMatrix: 'modelMatrix_', viewMatrix: 'viewMatrix_', modelViewMatrix: 'modelViewMatrix_', projectionMatrix: 'projectionMatrix_', normalMatrix: 'normalMatrix_',
  gl_FragCoord: 'fragCoord_', gl_PointCoord: 'pointCoord_', gl_FrontFacing: 'frontFacing_', gl_FragColor: 'outColor_', gl_Position: 'outPosition_', gl_PointSize: 'pointSize_' };

class Encoder extends TSLEncoder {
  // every GLSL variable becomes a real variable (.toVar()): worked out once, where it stands. Without it TSL writes the whole formula again at every use.
  emitVariables(node, root = true) { const { name, type, value, next } = node; let v; this.addImport(type);
    if (value) { v = this.emitExpression(value); if (value.isNumericExpression || value.isNumber || /^-?\s*[\d.]+(e-?\d+)?$/.test(v) || type === 'float' || type === 'int') v = `${type}( ${v} )`; } else v = `${type}( ${type === 'bool' ? 'false' : 0} )`;
    return `${root ? 'const ' : ''}${name} = ${v}.toVar()` + (next ? ', ' + this.emitVariables(next, false) : ''); }
  // numbers stay numbers: "-1." and "1./3." would otherwise turn into JavaScript that has no .mul() and the like
  emitExpression(node, output = null) {
    if (node.isUnary && node.type === '-') { this.addImport('float'); if (node.expression.isNumber) return node.expression.type === 'int' ? `int( ${-node.expression.value} )` : `float( ${-node.expression.value} )`; return this.emitExpression(node.expression) + '.negate()'; }
    // pow() of a negative number is undefined and comes out as "not a number" on some graphics cards: small whole powers are written as products
    if (node.isFunctionCall && node.name === 'pow' && node.params?.[1]?.isNumber && [2, 3, 4].includes(Number(node.params[1].value))) { const n = 'pow' + Number(node.params[1].value); this.addImport(n); return `${n}( ${this.emitExpression(node.params[0])} )`; }
    if (node.isOperator && node.isNumericExpression) { this.addImport('float'); return `float( ${this.num(node)} )`; }
    return super.emitExpression(node, output); }
  num(n) { return n.isNumber ? String(Number(n.value)) : n.isUnary ? '-(' + this.num(n.expression) + ')' : '(' + this.num(n.left) + n.type + this.num(n.right) + ')'; }
}
export const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, '').replace(/\\\n/g, ' ');
// the preprocessor: #define (with and without parameters), #ifdef, #ifndef, #if defined(), #else, #endif
export function preprocess(src, defines = {}, warn = () => {}) {
  const D = Object.fromEntries(Object.entries(defines).map(([k, v]) => [k, { body: String(v === true ? '' : v) }])), out = [], on = [], live = () => on.every(x => x);
  const expand = (s, depth = 0) => { if (depth > 20) return s; let hit = false;
    for (const [k, d] of Object.entries(D)) { const r = new RegExp('(?<![\\w.])' + k + '\\b', 'g'); if (!r.test(s)) continue; r.lastIndex = 0;
      if (!d.args) { s = s.replace(r, () => { hit = true; return d.body; }); continue; }
      let m; while ((m = r.exec(s))) { let i = r.lastIndex; while (/\s/.test(s[i])) i++; if (s[i] !== '(') continue; let n = 0, a = i + 1; const A = []; for (; i < s.length; i++) { if ('(['.includes(s[i])) n++; if (')]'.includes(s[i])) n--; if ((s[i] === ',' && n === 1) || n === 0) { A.push(s.slice(a, i).trim()); a = i + 1; if (!n) break; } }
        const b = d.body.replace(new RegExp('\\b(' + d.args.join('|') + ')\\b', 'g'), (_, x) => A[d.args.indexOf(x)]); s = s.slice(0, m.index) + b + s.slice(i + 1); r.lastIndex = m.index + b.length; hit = true; } }
    return hit ? expand(s, depth + 1) : s; };
  const truth = e => { try { const t = expand(e.replace(/defined\s*\(?\s*(\w+)\s*\)?/g, (_, x) => x in D ? '1' : '0')).replace(/\b[A-Za-z_]\w*\b/g, '0'); if (!/^[\d\s.()!&|<>=+\-*/%]*$/.test(t)) throw 0; return !!Function('return (' + t + ')')(); } catch (_) { warn('the condition #if ' + e + ' was not understood and is taken as false'); return false; } };
  for (const line of src.split('\n')) { const m = /^\s*#\s*(\w+)\s*(.*)$/.exec(line); if (!m) { if (live()) out.push(expand(line)); continue; } const [, k, rest] = m;
    if (k === 'ifdef') on.push(rest.trim() in D); else if (k === 'ifndef') on.push(!(rest.trim() in D)); else if (k === 'if') on.push(truth(rest)); else if (k === 'else') on.push(!on.pop()); else if (k === 'elif') { const was = on.pop(); on.push(!was && truth(rest)); } else if (k === 'endif') on.pop();
    else if (!live()) continue; else if (k === 'define') { const d = /^(\w+)(\(([^)]*)\))?\s*(.*)$/.exec(rest); D[d[1]] = { body: d[4].trim(), args: d[2] && d[3].split(',').map(x => x.trim()) }; } else if (k === 'undef') delete D[rest.trim()]; else if (k === 'include') warn(`#include ${rest}: a chunk of three's own shaders. Take the GLSL after the page has run (renderer.info.programs), or replace the material with a built-in one`); }
  return out.join('\n'); }
// braces around every branch: the transpiler loses the end of a branch without them
export function braces(src) { let i = 0; const n = src.length, ws = () => { const a = i; while (i < n && /\s/.test(src[i])) i++; return src.slice(a, i); }, paren = () => { let d = 0; const a = i; do { if (src[i] === '(') d++; if (src[i] === ')') d--; i++; } while (d > 0 && i < n); return src.slice(a, i); }, word = () => (/^[A-Za-z_]\w*/.exec(src.slice(i, i + 40)) || [''])[0];
  const body = () => { const b = stmt().trim(); return b[0] === '{' ? b : '{' + b + '}'; };
  function stmt() { const o = ws(), w = word(); if (src[i] === '{') { i++; let b = '{'; while (ws(), src[i] !== '}') { if (i >= n) throw new Error('a { without its }'); b += stmt(); } i++; return o + b + '}\n'; }
    if (w === 'if') { i += 2; ws(); let r = o + 'if' + paren() + body(); const save = i; ws(); if (word() === 'else') { i += 4; ws(); r += ' else ' + (word() === 'if' ? stmt().trim() : body()); } else i = save; return r + '\n'; }
    if (w === 'for' || w === 'while') { i += w.length; ws(); return o + w + paren() + body() + '\n'; }
    let d = 0; const a = i; while (src[i] !== ';' || d > 0) { if (src[i] === '(') d++; if (src[i] === ')') d--; if (++i > n) throw new Error('no end: ' + src.slice(a, a + 80)); } i++; return o + src.slice(a, i) + '\n'; }
  let out = ''; while (i < n) { out += ws(); if (i >= n) break; const a = i; while (i < n && src[i] !== ';' && src[i] !== '{') i++; if (src[i] === ';') { i++; out += src.slice(a, i) + '\n'; } else { out += src.slice(a, i); out += stmt(); } }
  return out; }
// the top level: declarations and functions
function split(s) { const decl = [], fns = []; let i = 0; while (i < s.length) { while (/\s/.test(s[i])) i++; if (i >= s.length) break; const a = i; while (i < s.length && s[i] !== ';' && s[i] !== '{') i++;
    if (s[i] === ';' || i >= s.length) { decl.push(s.slice(a, i).trim()); i++; continue; } const head = s.slice(a, i).trim(); if (/^struct\b/.test(head)) { while (s[i] !== ';') i++; decl.push(s.slice(a, i).trim()); i++; continue; }
    let d = 0; do { if (s[i] === '{') d++; if (s[i] === '}') d--; i++; } while (d > 0); const name = /(\w+)\s*\(/.exec(head)[1]; fns.push({ name, head, code: s.slice(a, i) }); }
  return { decl: decl.filter(Boolean), fns }; }
const list = d => d.split(/,(?![^(]*\))/).map(x => x.trim());

// one stage of one material -> functions in TSL. Tells what it needs from outside.
export function stage(src, { defines = {}, main = null, warn = () => {} } = {}) {
  let s = preprocess(strip(src), defines, warn).replace(/\bprecision\s+\w+\s+\w+\s*;/g, '').replace(/\b(highp|mediump|lowp)\b/g, '').replace(/#[^\n]*/g, '');
  const rename = {}; s = s.replace(/(?<![\w.])[A-Za-z_]\w*\b/g, w => GIVEN[w] ? GIVEN[w] : GLSL.has(w) ? w : TSL[w] !== undefined || JS.has(w) ? (rename[w] = w + '_') : w);
  const { decl, fns } = split(s), uniforms = [], varyings = [], attributes = []; let consts = '', outs = [];
  for (const d of decl) { let m;
    if ((m = /^(?:layout\s*\([^)]*\)\s*)?(?:flat\s+)?(uniform|varying|attribute|in|out)\s+(\w+)\s+([\s\S]+)$/.exec(d))) for (const v of list(m[3])) { const [, name, n] = /^(\w+)\s*(?:\[\s*([^\]]+)\s*\])?/.exec(v), e = { type: m[2], name, size: n && +n }; const kind = m[1] === 'in' ? (main === 'vertex' ? 'attribute' : 'varying') : m[1] === 'out' ? (main === 'vertex' ? 'varying' : 'target') : m[1]; ({ uniform: uniforms, varying: varyings, attribute: attributes, target: outs })[kind].push(e); }
    else if ((m = new RegExp(`^const\\s+(${TYPES})\\s+([\\s\\S]+)$`).exec(d))) for (const v of list(m[2])) { const e = /^(\w+)\s*=\s*([\s\S]+)$/.exec(v); if (e) consts += `#define ${e[1]} (${m[1]}(${e[2]}))\n`; else warn('a constant array has to become uniformArray() by hand: ' + d.slice(0, 80)); }
    else if (/^struct\b/.test(d)) warn('a struct: check it by hand: ' + d.slice(0, 60)); else if (new RegExp(`^(${TYPES})\\s+\\w+\\s*\\(`).test(d)) { /* a prototype */ } else warn(`a global variable that functions write to ("${d.slice(0, 60)}"): TSL has none. Hand it over as a parameter, and give two results back as one vector`); }
  if (consts) { const f = fns.map(x => preprocess(consts + x.code, {}, warn)); fns.forEach((x, i) => { x.code = f[i]; }); }
  if (outs.length) for (const f of fns) f.code = f.code.replace(new RegExp(`\\b${outs[0].name}\\b`, 'g'), 'outColor_'); if (outs.length > 1) warn('several targets (out ...): use mrt() by hand');
  // functions that read something of the point being drawn are written out where they are called: a real function can not see it
  const local = new Set([...varyings, ...attributes].map(v => v.name).concat('fragCoord_', 'pointCoord_', 'frontFacing_', 'position_', 'normal_', 'uv_', 'color_')), words = f => new Set(f.code.match(/(?<![\w.])[A-Za-z_]\w*/g)), inline = new Set(['main']); let grew = true;
  while (grew) { grew = false; for (const f of fns) if (!inline.has(f.name) && [...words(f)].some(w => w !== f.name && (local.has(w) || (w !== 'main' && inline.has(w))))) { inline.add(f.name); grew = true; } }
  for (const f of fns) { const body = f.code.slice(f.code.indexOf('{'));
    if (/\b(out|inout)\b/.test(f.head)) warn(`${f.name}(): an "out" parameter. Return a vector with all the results instead`); if (/\bsampler/.test(f.head)) warn(`${f.name}(): a texture as a parameter. Write the function out per texture`);
    if (new RegExp(`(?<!\\w)(${TYPES})\\s+\\w+\\s*\\[`).test(body)) warn(`${f.name}(): an array inside a function. Use array() by hand, or write the values out`);
    if (deepReturn(braces(f.code), f.name === 'main')) warn(`${f.name}(): a return inside nested branches, or inside if/else. In TSL it ends the wrong branch. Keep the result in a variable and return once at the end; only a lone if(...){ return x; } works`);
    if (inBranch(braces(f.code)).some(b => /\btexture(2D|3D|Cube)?\s*\(/.test(b))) warn(`${f.name}(): reads a texture inside a loop or a branch. Use textureLod(t, uv, 0.) there: WebGPU refuses the other kind as soon as the loop or the branch depends on the point being drawn`);
    if (/\bwhile\b/.test(body)) warn(`${f.name}(): a while loop. Write it as for with a fixed number of steps and break`); }
  let code = fns.map(f => { if (f.name !== 'main' || !main) return f.code; const [t, v] = main === 'vertex' ? ['vec4', 'outPosition_'] : ['vec4', 'outColor_'];
    return f.code.replace(/^[^{]*\{/, `${t} main(){ ${t} ${v}=vec4(0.);`).replace(/\breturn\s*;/g, `return ${v};`).replace(/\}\s*$/, ` return ${v}; }`); }).join('\n');
  let js = new Transpiler(new GLSLDecoder(), new Encoder()).parse(braces(code)); const im = /import \{ ([^}]*) \} from 'three\/tsl';/.exec(js), imports = im ? im[1].split(', ') : []; if (im) js = js.slice(im.index + im[0].length);
  js = js.replace(/\/\/ Polyfills[\s\S]*?(?=export const)/, '');
  for (const f of inline) js = js.replace(new RegExp(`(export const ${f}(?:_\\d+)? = [\\s\\S]*?\\n\\})(, \\{[^}]*\\})( \\);)`), '$1$3');
  for (const a of uniforms.filter(u => u.size)) js = element(js, a.name);
  const own = new Set([...uniforms, ...varyings, ...attributes].map(v => v.name).concat(Object.values(GIVEN)));
  return { js: js.replace(/export const/g, 'const').trim(), imports: imports.filter(n => !own.has(n)), uniforms, varyings, attributes, rename, functions: [...js.matchAll(/export const (\w+) =/g)].map(m => m[1]), uses: w => new RegExp(`(?<![\\w.])${w}\\b`).test(js) }; }
// a[ i ] -> a.element( i ), with whatever stands between the brackets
function element(s, a) { const r = new RegExp(`(?<![\\w.])${a}\\[`, 'g'); let m; while ((m = r.exec(s))) { let i = r.lastIndex, d = 1; while (d) { if (s[i] === '[') d++; if (s[i] === ']') d--; i++; } s = s.slice(0, m.index) + `${a}.element(${s.slice(r.lastIndex, i - 1)})` + s.slice(i); r.lastIndex = m.index + a.length; } return s; }
// is there a return other than at the end of the function or in a lone if at its first level?
function deepReturn(code, isMain) { let bad = false; const walk = (s, level, chained) => { let i = 0; while (i < s.length) { const m = /^(if|else|for|while|return)\b/.exec(s.slice(i, i + 8)); if (!m || /[\w.]/.test(s[i - 1] || ' ')) { i++; continue; } if (m[1] === 'return') { if (level > 1 || chained) bad = true; i += 6; continue; }
      let j = i + m[1].length; while (/\s/.test(s[j])) j++; if (m[1] === 'else' && s.slice(j, j + 2) === 'if') { j += 2; while (/\s/.test(s[j])) j++; } if (s[j] === '(') { let d = 0; do { if (s[j] === '(') d++; if (s[j] === ')') d--; j++; } while (d); while (/\s/.test(s[j])) j++; } if (s[j] !== '{') { i = j; continue; }
      let d = 0; const a = j; do { if (s[j] === '{') d++; if (s[j] === '}') d--; j++; } while (d); const isElse = m[1] === 'else' || /^\s*else\b/.test(s.slice(j)); walk(s.slice(a + 1, j - 1), level + 1, isElse); i = j; } };
  walk(code.slice(code.indexOf('{') + 1), 0, false); return bad; }

// the insides of all loops and branches of a function
function inBranch(s) { const out = [], r = /\b(if|else|for|while)\b/g; let m; while ((m = r.exec(s))) { let i = r.lastIndex, d = 0; while (i < s.length && (d || s[i] !== '{')) { if (s[i] === '(') d++; if (s[i] === ')') d--; i++; } const a = i; do { if (s[i] === '{') d++; if (s[i] === '}') d--; i++; } while (d && i < s.length); out.push(s.slice(a, i)); } return out; }

const V = { vec2: 'Vector2', vec3: 'Vector3', vec4: 'Vector4', mat3: 'Matrix3', mat4: 'Matrix4' };
function material(name, m, warn) {
  const points = m.used?.some(u => u.object === 'Points'), v = stage(m.vs, { defines: m.defines, main: 'vertex', warn: t => warn(`${name}, vertex: ${t}`) }), f = stage(m.fs, { defines: m.defines, main: 'fragment', warn: t => warn(`${name}, fragment: ${t}`) });
  const imports = new Set([...v.imports, ...f.imports, 'Fn', 'vec4']), L = [], need = (n, line, extra) => { if (v.uses(n) || f.uses(n)) { extra.forEach(x => imports.add(x)); L.push(`  const ${n} = ${line};`); } };
  const U = new Map([...v.uniforms, ...f.uniforms].map(u => [u.name, u])), back = Object.fromEntries(Object.entries({ ...v.rename, ...f.rename }).map(([a, b]) => [b, a])), names = [];
  for (const u of U.values()) { const src = back[u.name] || u.name, d = m.uniforms?.[src], val = d?.value; names.push(src === u.name ? src : `${src}: ${u.name}`); let e;
    if (/^sampler/.test(u.type)) { const t = { sampler2D: 'texture', sampler3D: 'texture3D', samplerCube: 'cubeTexture' }[u.type] || 'texture'; imports.add(t); e = `${t}( given.${src} ?? missing( '${name}', '${src}' ) )`; }
    else if (u.size) { imports.add('uniformArray'); const one = i => { const x = val?.[i]; return V[u.type] ? `new THREE.${V[u.type]}(${(x || []).join(', ')})` : String(+(x ?? 0)); }; e = `uniformArray( [ ${Array.from({ length: u.size }, (_, i) => one(i)).join(', ')} ], '${u.type}' )`; }
    else { imports.add('uniform'); e = /^mat/.test(u.type) ? `uniform( new THREE.${V[u.type]}()${val ? `.fromArray( [ ${val.join(', ')} ] )` : ''} )` : V[u.type] ? `uniform( new THREE.${V[u.type]}( ${(Array.isArray(val) ? val : []).join(', ')} ) )` : u.type === 'bool' ? `uniform( ${!!val}, 'bool' )` : u.type === 'int' ? `uniform( ${+(val ?? 0)}, 'int' )` : `uniform( ${+(val ?? 0)} )`; }
    L.push(`  const ${u.name} = ${e};`); }
  for (const x of new Map([...v.varyings, ...f.varyings].map(q => [q.name, q])).values()) { imports.add('varyingProperty'); L.push(`  const ${x.name} = varyingProperty( '${x.type}', '${x.name}' );`); }
  for (const a of v.attributes) { if (Object.values(GIVEN).includes(a.name)) continue; imports.add('attribute'); L.push(`  const ${a.name} = attribute( '${back[a.name] || a.name}', '${a.type}' );`); }
  need('position_', points ? "attribute( 'center', 'vec3' )" : 'positionGeometry', [points ? 'attribute' : 'positionGeometry']); need('normal_', 'normalGeometry', ['normalGeometry']); need('uv_', 'uv()', ['uv']); need('color_', "attribute( 'color', 'vec3' )", ['attribute']);
  need('modelMatrix_', 'modelWorldMatrix', ['modelWorldMatrix']); need('viewMatrix_', 'cameraViewMatrix', ['cameraViewMatrix']); need('modelViewMatrix_', 'cameraViewMatrix.mul( modelWorldMatrix )', ['cameraViewMatrix', 'modelWorldMatrix']); need('projectionMatrix_', 'cameraProjectionMatrix', ['cameraProjectionMatrix']);
  need('normalMatrix_', 'mat3( cameraViewMatrix ).mul( modelNormalMatrix )', ['mat3', 'cameraViewMatrix', 'modelNormalMatrix']); need('fragCoord_', 'vec4( screenCoordinate.x, screenSize.y.sub( screenCoordinate.y ), 0, 1 )', ['screenCoordinate', 'screenSize']); need('frontFacing_', 'frontFacing', ['frontFacing']);
  if (f.uses('fragCoord_') && /fragCoord_\.(z|w)/.test(f.js)) warn(`${name}, fragment: gl_FragCoord.z or .w is used: take it from depth or viewZ by hand`);
  if (points) { ['varyingProperty', 'positionGeometry', 'screenSize', 'screenCoordinate', 'vec2'].forEach(x => imports.add(x)); L.push("  // as the graphics card does it for a real point: never smaller than one pixel, and the place inside the point is counted from its exact middle\n  const pointSize_ = varyingProperty( 'float', 'pointSize_' ), pointMid_ = varyingProperty( 'vec2', 'pointMid_' ), pointCoord_ = screenCoordinate.xy.sub( pointMid_ ).div( pointSize_ ).add( .5 );"); } else if (v.uses('pointSize_')) { imports.add('float'); L.push('  const pointSize_ = float( 0 ).toVar();'); }
  if (m.vs.includes('logdepthbuf') || m.fs.includes('logdepthbuf')) warn(`${name}: logarithmic depth: set logarithmicDepthBuffer on the renderer instead`);
  const ind = s => s.split('\n').map(x => '    ' + x).join('\n'), stageJs = (k, s, call) => `  const ${k} = ( () => {\n${ind(s.js)}\n    return { ${s.functions.join(', ')} };\n  } )();`, b = m.blending || {}, K = { transparent: !!m.transparent, depthTest: m.depthTest !== false, depthWrite: m.depthWrite !== false, side: m.side ?? 0, blending: b.mode ?? 1, ...(b.mode === 5 ? { blendSrc: b.src, blendDst: b.dst, blendSrcAlpha: b.srcAlpha ?? null, blendDstAlpha: b.dstAlpha ?? null } : {}), premultipliedAlpha: !!b.premultiplied };
  const vert = points ? 'Fn( () => { const p = vertexStage.main().toVar(); pointSize_.assign( pointSize_.max( 1 ) ); pointMid_.assign( p.xy.div( p.w ).mul( vec2( .5, -.5 ) ).add( .5 ).mul( screenSize ) ); return vec4( p.xy.add( positionGeometry.xy.mul( pointSize_ ).mul( 2 ).div( screenSize ).mul( p.w ) ), p.zw ); } )()' : 'vertexStage.main()';
  return { imports, code: `// ${points ? 'points: draw it with a Mesh whose geometry is pointQuads( oldGeometry )' : m.type || 'ShaderMaterial'}\nexport function ${name}( given = {} ) {\n${L.join('\n')}\n${stageJs('vertexStage', v)}\n${stageJs('fragmentStage', f)}\n  const material = new THREE.NodeMaterial(); material.fog = false; material.lights = false;\n  Object.assign( material, ${JSON.stringify(K)} );\n  material.vertexNode = ${vert}; material.fragmentNode = fragmentStage.main();\n  return { material, uniforms: { ${names.join(', ')} }, functions: { ...vertexStage, ...fragmentStage } };\n}\n`, points };
}
const HELP = `// WebGPU has no large points (gl_PointSize): every point becomes a small square of its own, exactly where the point's square was.
export function pointQuads( old ) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( [ -.5,-.5,0, .5,-.5,0, .5,.5,0, -.5,.5,0 ], 3 ) ); g.setIndex( [ 0,1,2, 0,2,3 ] );
  for ( const [ k, a ] of Object.entries( old.attributes ) ) g.setAttribute( k === 'position' ? 'center' : k, new THREE.InstancedBufferAttribute( a.array, a.itemSize, a.normalized ) ); g.instanceCount = old.attributes.position.count; return g; }
const missing = ( m, u ) => { throw new Error( \`\${m}: hand over the texture \${u}\` ); };`;

if (process.argv[1] && path.resolve(process.argv[1]).endsWith('glsl2tsl.mjs')) {
  const [, , file, out, only] = process.argv; if (!file || !out) { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 6).map(x => x.replace(/^\/\/ ?/, '')).join('\n')); process.exit(3); }
  const W = [], text = fs.readFileSync(file, 'utf8'); let js;
  if (/\.json$/.test(file)) { const d = JSON.parse(text), L = Object.entries(d).filter(([n]) => !only || only.split(',').includes(n)).map(([n, m]) => ({ n, ...material(n, m, t => W.push(t)) })), I = new Set(L.flatMap(x => [...x.imports]));
    js = `// made by glsl2tsl.mjs from ${path.basename(file)}\nimport * as THREE from 'three/webgpu';\nimport { ${[...I].sort().join(', ')} } from 'three/tsl';\n\n${HELP}\n\n${L.map(x => x.code).join('\n')}`; console.log(L.map(x => x.n + (x.points ? ' (points)' : '')).join(', ')); }
  else { const r = stage(text, { warn: t => W.push(t) }); js = `// made by glsl2tsl.mjs from ${path.basename(file)}\nimport { ${r.imports.sort().join(', ')} } from 'three/tsl';\n\nexport const make = ( { ${[...r.uniforms, ...r.varyings].map(x => x.name).join(', ')} } = {} ) => {\n${r.js}\nreturn { ${r.functions.join(', ')} }; };\n`; console.log(r.functions.join(', ')); }
  fs.writeFileSync(out, js); console.log(`${out}  ${(js.length / 1024).toFixed(1)} KB`); if (W.length) console.log(`\nTo solve by hand (in the GLSL, before the conversion; then run again):\n` + [...new Set(W)].map(x => ' - ' + x).join('\n')); }
