// The shapes and the paths of the model, taken as they are from src/app.html, so that the example can not drift away from it
import fs from 'fs';
const src = fs.readFileSync(process.env.APP, 'utf8');
const cut = (a, b, inc = false) => { const i = src.indexOf(a); if(i < 0 || src.indexOf(a, i+1) >= 0) throw new Error('start: ' + a); const j = src.indexOf(b, i + a.length); if(j < 0) throw new Error('end: ' + b); return src.slice(i, inc ? j + b.length : j); };
const parts = [
  "const EGGY = 1.38, EGG = .05;", 
  cut("const CHAKRAS = [", "\n", true), cut("const COARSE = [", "\n];", true), cut("const sq = Math.sqrt;", "const V3 = "), cut("const V3 = ", "\n", true),
  cut("const jCh = ", "/* ---- body-envelope mesh"), cut("function surfaceNets(", "const ENV_OFF"), cut("const ENV_OFF = .06;", "function envelope("), cut("function envelope(", "\nconst ENVH") ,
  cut("function onSkin(", "\n", true), cut("function polyGeo(lines){", "\n}\n", true), cut("const MER = [", "const merMat ="),
  "const MPN = merLines.length*421;", cut("const FL = 34,", "const fm = "),
  cut("const tubeN = 12, seg = 700", "const tlm = ").replace("const tubeN", "const H = " + JSON.stringify(JSON.parse(fs.readFileSync('dump.json')).vortex.u.H) + ";\nconst tubeN"),
  cut("const NAZ = 10, SEG = 150", "// the age of a pulse"),
];
let g = parts.join('\n'); 
fs.writeFileSync('gen/geo.js', `// made by geo.mjs from src/app.html: do not edit\nexport default function geometry(T){\n${g}\nreturn {EGGY, EGG, CHAKRAS, merLines, MER, polyGeo, onSkin, skinJ, bodyCJ, envelope, FL, FN, fg, tg, lg, pg, V3, H, TA, YUP}; }\n`);
console.log('geo', g.length);
