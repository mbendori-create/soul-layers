// What can be read from a version without drawing it: the engine, the defaults, the structures that the user's rules name, the sharpness, the buttons, the texts, and how much there is to draw.
const fs = require('fs');

// runs in the page
function inPage(){
  const s = window.__soul, G = window.G, S = G.first, T = s.scene.constructor, out = {}, bare = c => c.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '');
  out.engine = String(window.__THREE__ || '');
  const fig = bare(s.vm.fragmentShader), calls = f => (fig.match(new RegExp('\\b' + f + '\\(', 'g')) || []).length - 1; out.bodyD = calls('bodyD'); out.sdfW = calls('sdfW');
  const mats = new Set(); s.scene.traverse(o => { for(const m of [].concat(o.material || [])) if(m.isShaderMaterial) mats.add(m); }); out.shaders = [...new Set([...mats].map(m => bare(m.fragmentShader)))];
  // the torus: where the lines run, the moment of the breath at every point (so also the place where the pulses meet), and where a breath starts
  out.torus = s.torObjs.length && s.torObjs[0].g.children.map(c => { const a = c.geometry.attributes, sum = k => a[k] ? +Array.from(a[k].array).reduce((x, y) => x + Math.abs(y), 0).toFixed(2) : null, m = c.material.uniforms, n = a.position.count; return { n, when:[sum('td')/n, sum('tu')/n, m.off && +m.off.value || 0] }; });
  let tubes = null; s.scene.traverse(o => { if(o.isLineSegments && o.geometry.attributes.tk) tubes = o; });
  const V = G.PART.vortex().filter(Boolean); out.vortex = { tubes:tubes ? new Set(tubes.geometry.attributes.tk.array).size : 0, asLines:!!tubes, column:s.scene.children.some(c => c.material === s.vxm), points:V.reduce((n, o) => n + (o.isPoints ? o.geometry.attributes.position.count : 0), 0) };
  const f = G.PART.egg()[0], fv = f ? bare(f.material.vertexShader).replace(/\s/g, '') : ''; out.egg = { points:f ? f.geometry.attributes.position.count : 0, down:/fract\(position\.y\+time\*position\.z/.test(fv) && /y=cos\(th\)/.test(fv), up:/mix\(-b,b,v\)/.test(fv) };
  const bl = s.shells.filter(h => h.t.id === 'bracha'); out.blessing = { fields:bl.length, bodies:bl.filter(h => h.env).length };
  out.layers = {}; for(const h of s.shells){ const L = out.layers[h.t.id] = out.layers[h.t.id] || { walls:0, bodies:0, op:h.t.op }; L.walls++; if(h.env) L.bodies++; if(L.walls === 1){ L.name = h.t.name; L.lines = ['gn', 'gw', 'hat'].map(k => h.u && h.u[k] ? +(+h.u[k].value).toFixed(4) : null); } }
  // the choices with which the model opens, and the sliders
  const flat = (o, p, r) => { for(const k in o){ const v = o[k]; if(v && typeof v === 'object') flat(v, p + k + '.', r); else r[p + k] = v; } return r; }; out.defaults = flat(S, '', {});
  out.sliders = {}; document.querySelectorAll('input[type=range]').forEach(e => { out.sliders[e.id] = [e.min, e.max, e.defaultValue].join(' '); });
  // the sharpness of the three levels on this screen, and the times (ms for one picture) at which it steps down and up again. Nothing is resized: only the number is read
  const size = s.R.setSize; s.R.setSize = () => {}; out.sharp = [0, 1, 2].map(q => { s.setQ(q); return { start:+s.R.getPixelRatio().toFixed(2), max:s.QL[q].max, min:s.QL[q].min, slow:s.QL[q].slow, up:s.QL[q].up }; }); s.setQ(S.q || 0); s.R.setSize = size;
  out.antialias = !!s.R.getContext().getContextAttributes().antialias;
  // how much there is of every part
  out.count = {}; for(const k in G.PART){ let tri = 0, line = 0, pt = 0; const seen = new Set(); for(const r of G.PART[k]()) if(r) r.traverse(o => { const g = o.geometry; if(!g || seen.has(o)) return; seen.add(o); const n = Math.min(g.drawRange.count, g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0); if(o.isDots) pt += g.instanceCount; else if(o.isPoints) pt += n; else if(o.isLine) line += n/2; else if(o.isMesh) tri += n/3; }); out.count[k] = { tri:Math.round(tri), line:Math.round(line), pt }; }
  out.buttons = {}; document.querySelectorAll('button').forEach(e => { const d = Object.entries(e.dataset).filter(([k]) => k !== 'on').map(([k, v]) => k + '=' + v).join(' '), k = e.id ? '#' + e.id : d; if(k) out.buttons[k] = (e.textContent || '').replace(/\s+/g, ' ').trim() || e.getAttribute('aria-label') || ''; });
  return out;
}

// How long a shader is once every call of a function is written out, as a graphics card does it: the number of statements. This is what made the live site stop on some devices.
function spread(code){
  const F = {}; for(const m of code.matchAll(/(?:^|[;}\s])(?:float|int|bool|void|[iub]?vec[234]|mat[234])\s+(\w+)\s*\(([^()]*)\)\s*\{/g)){ let i = m.index + m[0].length, d = 1; const a = i; while(d && i < code.length){ if(code[i] === '{') d++; if(code[i] === '}') d--; i++; } (F[m[1]] = F[m[1]] || []).push(code.slice(a, i - 1)); }
  const memo = {}, len = f => { if(memo[f] !== undefined) return memo[f]; memo[f] = 0; const b = F[f].reduce((x, y) => x.length > y.length ? x : y); let n = (b.match(/;/g) || []).length; for(const c of b.matchAll(/\b(\w+)\s*\(/g)) if(F[c[1]] && c[1] !== f) n += len(c[1]); return memo[f] = n; };
  return F.main ? len('main') : 0;
}

// the Hebrew texts of a version, wherever they stand in the file
function texts(file){ const t = fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, ''), S = new Set(); for(const part of t.split(/['"`<>\n\\{}$]|\*\/|\/\*/)) if(part.length < 3000 && /[\u05d0-\u05ea]/.test(part)){ const v = part.replace(/\s+/g, ' ').trim(); if(v.length > 1 && !/\/\//.test(v)) S.add(v); } return S; }
// words in the code that ask which device or card this is
const DEVICE = /WEBGL_debug_renderer_info|UNMASKED_RENDERER|UNMASKED_VENDOR|deviceMemory|hardwareConcurrency|getGPUTier/g;
const deviceWords = file => { const t = fs.readFileSync(file, 'utf8'), i = t.search(/const stage\s*=/); return [...new Set(t.slice(i).match(DEVICE) || [])]; };

module.exports = { inPage, spread, texts, deviceWords };
