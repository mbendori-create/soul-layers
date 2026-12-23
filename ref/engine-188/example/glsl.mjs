import fs from 'fs'; import {strip} from './norm.mjs'; import {conv} from './tsl.mjs';
const d = JSON.parse(fs.readFileSync(new URL('./dump.json', import.meta.url)));
const once = (s, a, b) => { const n = s.split(a).length - 1; if(n !== 1) throw new Error(n + ' x ' + String(a).slice(0, 80)); return s.replace(a, () => b); };
const bare = s => strip(s).replace(/^\s*precision[^;]*;/, '').replace(/uniform [^;]*;/g, '').replace(/varying [^;]*;/g, '').replace(/attribute [^;]*;/g, '');
/* the figure and the bodies of light around it: exactly the code of the site. What changes is only the way things are handed over:
   a function gets the pixel and the distance as parameters, and gives back two values together. The forms of damage are left out here (all zero in this example). */
export function figure(){
  let s = bare(d.fig.fs);
  s = s.replace(/ if\(ctn>\.5\) for\(int i=0;i<3;i\+\+\) if\(ct\[i\]\.w>0\.\) d=smax[^;]*;/, '').replace(/vec3 grime\([\s\S]*?\n(?=float gz)/, '').replace(/float gz;/, '')
   .replace(/ if\(dk\.x\+dk\.y\+dk\.z>\.003\)[^;]*;/, '').replace(/ if\(ctn>\.5\)\{ vec3 q=p[\s\S]*?smoothstep\(\.002,\.006,e\)\); \}/, '');
  s = s.replace(/ #define SP[^\n]*\n/, '').replace(/SP\((vec3\([^)]*\)),(vec3\([^)]*\))\)/g, (m, c, r) => `spot(q,${c},${r})`); s = once(s, 'vec3 skin(', 'float spot(vec3 q,vec3 c,vec3 r){ vec3 e=(q-c)/r; return exp(-dot(e,e)); }\nvec3 skin(');
  s = once(s, 'vec3 dither(vec3 c,float k){', 'vec3 dither(vec3 c,float k,vec2 fc){'); s = once(s, 'ign(gl_FragCoord.xy)+k', 'ign(fc)+k');
  s = s.replace(/vec4 light\([^\n]*\n/, '').replace(/vec4 wallOf\([^\n]*\n/, '');
  s = once(s, 'float fineK(){', 'float fineK(float gz){'); s = once(s, 'vec3 relief(vec3 n,vec3 p){ float fine=fineK();', 'vec3 relief(vec3 n,vec3 p,float gz){ float fine=fineK(gz);');
  s = once(s, 'vec3 shade(vec3 p,vec3 rd,vec3 n,vec4 h,float o,out float fr){', 'vec4 shade(vec3 p,vec3 rd,vec3 n,vec4 h,float o,float gz){ float fr=0.;'); s = once(s, 'fine=fineK(),', 'fine=fineK(gz),');
  s = once(s, 'else return vec3(1.,.86,.5)*(.05+.85*fr)+(F*.7+hilC*.4)*(.05+.9*fr)+C*.5+selC*fr*.6+vec3(1.,.8,.45)*sp*.3;', 'else { c=vec3(1.,.86,.5)*(.05+.85*fr)+(F*.7+hilC*.4)*(.05+.9*fr)+C*.5+selC*fr*.6+vec3(1.,.8,.45)*sp*.3; } if(fmode>1.5){ return vec4(c,fr); }');
  s = once(s, 'return c*mix(1.,1.45*dot(c,vec3(.3,.55,.15)),.42)*1.16; }', 'return vec4(c*mix(1.,1.45*dot(c,vec3(.3,.55,.15)),.42)*1.16,fr); }');
  s = once(s, 'void main(){', 'vec4 figureColor(vec3 vW,vec3 cameraPos,vec2 fc){'); s = s.replace(/\bcameraPosition\b/g, 'cameraPos'); s = once(s, 'ign(gl_FragCoord.xy)*big', 'ign(fc)*big'); s = once(s, 'if(tf<=tn) discard;', 'if(tf<=tn){ return vec4(0.); }');
  s = once(s, 'int k=0; vec3 hp=ro,', 'float gz=0.; int k=0; vec3 hp=ro,'); s = once(s, 'relief(normalize(hn),hb)', 'relief(normalize(hn),hb,gz)');
  s = once(s, 'float fr; hc=shade(hb,rd,hn,hh,ho,fr);', 'vec4 sd=shade(hb,rd,hn,hh,ho,gz); float fr=sd.w; hc=sd.xyz;');
  s = once(s, 'gl_FragColor=vec4(', 'return vec4('); s = once(s, ',231.),ha+', ',231.,fc),ha+');
  return s; }
export const FIG_U = ['B','off','brf','tim','cutc','qd','pxa','vx','glow','bright','fg','fig','xr','ftm','chk','hilC','selC','ck','dens','fmode','figOn','on','cl','of'];
if(process.argv[1].endsWith('glsl.mjs')){ const g = figure(); fs.writeFileSync('out/fig2.glsl', g); const r = conv(g, {arrays:['on','cl','of','ck'], provided:FIG_U}); fs.writeFileSync('out/fig2.js', r.code); console.log(r.names.join(' ')); console.log(r.code.length, (r.code.match(/undefined|NaN/g)||[]).length); }
