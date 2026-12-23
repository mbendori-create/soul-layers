// The rest of the drawing code: common light and tone, the walls of the golden egg, the vortex, the flows and the torus. Each becomes a function of the values it used to read by itself.
import fs from 'fs'; import {conv} from './tsl.mjs'; import {figure, FIG_U} from './glsl.mjs'; import {strip} from './norm.mjs'; import {figure188} from './glsl188.mjs';
const d = JSON.parse(fs.readFileSync('dump.json')), src = fs.readFileSync(process.env.APP, 'utf8');
const once = (s, a, b) => { const n = s.split(a).length - 1; if(n !== 1) throw new Error(n + ' x ' + String(a).slice(0, 80)); return s.replace(a, () => b); };
const tpl = name => { const m = new RegExp('const ' + name + ' = `([\\s\\S]*?)`;').exec(src); if(!m) throw new Error(name); return m[1]; };
const bare = s => strip(s).replace(/uniform [^;]*;/g, '').replace(/varying [^;]*;/g, '').replace(/attribute [^;]*;/g, '').replace(/\$\{\w+\}/g, '');
const tone = once(once(tpl('TONE'), 'vec3 dither(vec3 c,float k){', 'vec3 dither(vec3 c,float k,vec2 fc){'), 'gl_FragCoord.xy', 'fc').replace('light(vec3 l,float k)', 'light(vec3 l,float k,vec2 fc)').replace('dither(e,k)', 'dither(e,k,fc)').replace('wallOf(vec3 t,vec3 c,float k)', 'wallOf(vec3 t,vec3 c,float k,vec2 fc)').replace('dither(1.-exp(-1.7*t*c),k)', 'dither(1.-exp(-1.7*t*c),k,fc)');
const psize = once(once(tpl('PSIZE'), 'float psize(float px,float pr,float top,out float dim,out float blur){', 'vec3 psize(float px,float pr,float top){ float dim=0.,blur=0.;'), 'return s;', 'return vec3(s,dim,blur);');
const bokeh = once(once(tpl('BOKEH'), 'float bokeh(float blur){ float r2=4.*dot(gl_PointCoord-.5,gl_PointCoord-.5); if(r2>=1.) discard;', 'float bokeh(float blur,vec2 pc){ vec2 pd=pc-.5; float r2=4.*dot(pd,pd); if(r2>=1.){ return 0.; }'), 'min(1.,e*4.)', 'min(1.,e*4.)');
const common = tone + psize + bokeh + tpl('SIMPLEX');
// a shader whose result is gl_FragColor -> a function
const fn = (code, head) => { let s = bare(code); s = once(s, 'void main(){', head + '{ vec4 res=vec4(0.);').replace(/gl_FragColor/g, 'res').replace(/\bcameraPosition\b/g, 'cameraPos').replace(/dither\((.*?),ORDER\)/g, 'dither($1,ORDER,fc)').replace(/,ORDER\);/g, ',ORDER,fc);'); const i = s.lastIndexOf('}'); return s.slice(0, i) + ' return res; }'; };
const lit = s => s.replace(/light\((.*),(\d+)\.\)/g, 'light($1,$2.,fc)');
const wallF = tpl('LN') + tpl('LO') + fn(tpl('SFS'), 'vec4 wallColor(vec3 vW,vec3 vN,vec2 vUv,vec3 vF,vec3 cameraPos,vec2 fc)').replace(/if\(([^;{]*)\) discard;/g, 'if($1){ discard; }');
const envF = tpl('LN') + tpl('LO') + fn(tpl('EFS'), 'vec4 envColor(vec3 vW,vec3 vN,vec3 vL,float vF,vec3 cameraPos,vec2 fc)').replace(/if\(([^;{]*)\) discard;/g, 'if($1){ discard; }');
let vx = fn(tpl('VXF'), 'vec4 vortexColor(float vy,vec3 vN,vec3 vW,float vF,float vG,vec3 cameraPos,vec2 fc)').replace(/HALO/g, '3.4'); vx = lit(vx.replace(/\*\(vdn>\.001\?vgap\(vy,atan\(vN\.z,vN\.x\)\):1\.\)/, ''));
const main = k => { const s = d[k].fs; return s.slice(s.indexOf('void main(){')); }, mainV = k => { const s = d[k].vs; return s.slice(s.indexOf('void main(){')); };
const heat = 'vec3 heat(float x){ return mix(vec3(1.),vec3(1.,.93,.66),smoothstep(0.,.07,max(x,0.))); }', trail = 'float trail(float x){ return x>=0. ? exp(-x*7.) : exp(x*60.); }', age = 'float ag(float t){ float d=fract(ph+off-t); return d>.92 ? d-1. : d; }';
if(!d.torL.fs.includes(heat) || !d.torL.fs.includes(trail) || !d.torL.fs.includes(age)) throw new Error('torus code changed');
const torL = heat + trail + age + fn(main('torL'), 'vec4 torLine(float vd,float vu,float vw)');
const torP = heat + fn(main('torP'), 'vec4 torPoint(float va,float vx,float vk,vec2 pc)').replace(/gl_PointCoord/g, 'pc').replace('if(r>.5) discard;', 'if(r>.5){ return vec4(0.); }');
const pearls = age + /float pearls\([\s\S]*?: 0\.; \}/.exec(d.torP.vs)[0];
const F = {
  common:[common, [], ['light','wallOf'], []],
  figure:[figure(), FIG_U, [], ['on','cl','of','ck']],
  figure188:[figure188(), [...FIG_U, 'dist', 'chanAt', 'mer'], [], ['on','cl','of','ck']],
  wall:[wallF, ['light','wallOf','dither','ign','hi','cutc','a0','key','rimL','gloss','disp','rot','P','M','th','hat','tim','seed','grid','gn','op','cf','SIDE','fn','col','ORDER','glow','gw','veil'], [], []],
  env:[envF, ['light','wallOf','dither','ign','hi','cutc','a0','key','lines','ph','flow','tim','cf','SIDE','grid','col','ORDER','glow','veil'], [], []],
  vortex:[vx, ['light','flow','tim','F','H','X','hi'], [], []],
  torL:[torL, ['ph','off','dir','pulse','hi'], [], []],
  torP:[torP, [], [], []],
  pearls:[pearls, ['ph','off'], [], []],
};
let out = `// made by parts.mjs from the shaders of src/app.html: do not edit\n`; const used = new Set(), body = [];
for(const [k, [glsl, provided, inline, arrays]] of Object.entries(F)){ const r = conv(glsl, {provided, inline, arrays}); r.names.forEach(n => used.add(n)); const names = [...r.code.matchAll(/export const (\w+) =/g)].map(m => m[1]);
  body.push(`export const ${k} = ({ ${[...new Set(provided)].map(p => p).join(', ')} } = {}) => {\n${r.code.replace(/export const/g, 'const')}\nreturn { ${names.join(', ')} }; };`); }
fs.writeFileSync('gen/parts.js', out + `import { ${[...used].join(', ')} } from 'three/tsl';\n` + body.join('\n\n')); console.log('parts', [...used].length, fs.statSync('gen/parts.js').size);
