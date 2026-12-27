#!/usr/bin/env node
// The guardian of the soul-layers model: draws the approved version and a new one at exactly the same moment, and says what changed.
//
//   node guard.cjs                                       the approved version (the live site) against a fresh build of src/app.html
//   node guard.cjs --new page.html --approved old.html   two built files, or for --approved a branch or commit that holds index.html or app/index.html
//   --expect figure,egg    the parts that were meant to change: they are shown, and everything else has to stay the same
//                          panel = the page around the model: buttons, names, texts and the colours beside the names
//                          walls:yechida = only this layer was meant to change (more than one: walls:chaya+goral). walls alone lets every layer change
//                          figure:skin = only the look in skin was meant to change (also figure:gold, figure:glass)
//   --steps rules,pictures,weight,tests                  only some of the steps (default: rules, pictures and weight)
//   --full                 with the tests also the slow ones (about half an hour)
//   --out folder           where the report goes (default: a new folder in the temporary folder)
//
// Ends with 0: nothing changed; 1: stop, a rule is broken; 2: something changed that needs the user's decision; 3: the check did not work, or not everything was checked.
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), { execFileSync, spawn } = require('child_process');
const P = require('./page.cjs'), F = require('./facts.cjs'), speed = require('./speed.cjs'), report = require('./report.cjs'), sheet = require('./sheet.cjs');

const T0 = Date.now(), say = s => console.log(`[${String(Math.round((Date.now() - T0)/1000)).padStart(4)}s] ${s}`), R = { rules:[], parts:[], looks:[], weight:[], tests:[], notes:[], still:[], ran:[] };
// the check itself failed: also the report says so, so that nobody reads the report of an earlier run
const stop = m => { console.log('הבדיקה עצמה לא עבדה: ' + m); if(R.out) try{ report(Object.assign(R, { rules:[{ id:'works', he:'הבדיקה עצמה', state:'unchecked', why:[m] }], parts:[], looks:[], weight:[], tests:[], ran:[], approved:R.approved || '', fresh:R.fresh || '', date:'' }), R.out); }catch(e){} process.exit(3); };
const OPTS = {}; { const L = process.argv.slice(2), known = ['new', 'approved', 'expect', 'steps', 'full', 'out', 'help']; for(let i = 0; i < L.length; i++){ const m = L[i].match(/^--([a-z]+)(?:=(.*))?$/); if(!m || !known.includes(m[1])) stop(`${L[i]} is not an option. The options: ${known.map(k => '--' + k).join(' ')}`); OPTS[m[1]] = m[2] ?? (!['full', 'help'].includes(m[1]) && L[i + 1] !== undefined && !L[i + 1].startsWith('--') ? L[++i] : true); if(OPTS[m[1]] === true && !['full', 'help'].includes(m[1])) stop(`--${m[1]} needs a value`); } }
const arg = (k, d) => OPTS[k] ?? d;
if(arg('help')){ console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 15).join('\n').replace(/^\/\/ ?/gm, '')); process.exit(0); }
const STEPS = String(arg('steps', 'rules,pictures,weight')).split(','), FULL = !!arg('full', false), LAYERS = [], FIG = [], SKINS = { skin:'בעור', gold:'בזהב', glass:'בזכוכית' }, EXPECT = String(arg('expect', '')).split(',').filter(x => { const m = x.match(/^(walls|figure):(.+)$/); if(m) (m[1] === 'walls' ? LAYERS : FIG).push(...m[2].split('+')); return x && !m; });
if(EXPECT.includes('figure')) FIG.push(...Object.keys(SKINS)); { const no = FIG.find(x => !SKINS[x]); if(no) stop(`--expect: figure:${no} is not a look of the figure. The looks: ${Object.keys(SKINS).join(', ')}`); }
const skinOf = v => { const m = String(v.js || '').match(/fmode=(\d)/); return m ? ['gold', 'skin', 'glass'][+m[1]] : 'skin'; };      // which look of the figure a view shows; the model opens in skin
{ const known = [...P.PARTS.map(p => p.part), 'panel'], bad = EXPECT.filter(x => !known.includes(x)); if(bad.length) stop(`--expect: ${bad.join(', ')} is not a part. The parts: ${known.join(', ')}`); const s = STEPS.filter(x => !['rules', 'pictures', 'weight', 'tests'].includes(x)); if(s.length) stop('--steps: ' + s.join(', ') + ' is not a step'); }
const OUT = path.resolve(arg('out') || fs.mkdtempSync(path.join(os.tmpdir(), 'soul-guard-'))); fs.mkdirSync(path.join(OUT, 'pics'), { recursive:true });
// nothing of an earlier run stays in the folder
for(const f of ['report.html', 'summary.txt', 'result.json', 'before-after.jpg', 'a.html', 'b.html', 'approved.html', 'guard-build']) fs.rmSync(path.join(OUT, f), { recursive:true, force:true }); for(const f of fs.readdirSync(path.join(OUT, 'pics'))) if(/_(before|after|map)\.png$/.test(f)) fs.rmSync(path.join(OUT, 'pics', f)); R.out = OUT; R.expect = EXPECT;
const git = (...a) => execFileSync('git', a, { maxBuffer:1 << 28, stdio:['ignore', 'pipe', 'ignore'] }), isFile = f => { try{ return fs.statSync(f).isFile(); }catch(e){ return false; } };
let ROOT = null; try{ ROOT = git('rev-parse', '--show-toplevel').toString().trim(); }catch(e){}

// ---- the two versions
function approved(){
  const a = arg('approved', 'origin/main'); if(isFile(a)) return { file:path.resolve(a), name:path.basename(a) }; if(!ROOT) stop('run this inside the repository of the model, or give --approved a file');
  if(a === 'origin/main') try{ git('fetch', '-q', 'origin', '+main:refs/remotes/origin/main'); }catch(e){ say('the live site could not be fetched: using the copy that is already here'); R.offline = true; }
  const to = path.join(OUT, 'approved.html');
  for(const f of a === 'origin/main' ? ['index.html'] : ['app/index.html', 'index.html']) try{ const t = git('show', `${a}:${f}`); if(t.length < 5e5) continue; fs.writeFileSync(to, t); return { file:to, name:(a === 'origin/main' ? 'האתר החי' : a) + ', ' + git('log', '-1', '--format=%h, %cd', '--date=format:%d.%m.%Y %H:%M', a).toString().trim() }; }catch(e){}
  return stop('the approved version was not found: ' + a);
}
function fresh(){
  const n = arg('new'); if(n){ if(!isFile(n)) stop('no such file: ' + n); return { file:path.resolve(n), single:path.resolve(n), name:/^index\.html?$/.test(path.basename(n)) ? path.resolve(n).split(path.sep).slice(-3).join('/') : path.basename(n) }; }
  if(!ROOT || !isFile(path.join(ROOT, 'src/app.html'))) stop('src/app.html was not found: run this in the branch that holds the sources, or give --new a built file');
  const B = path.join(OUT, 'guard-build'); for(const d of ['src', 'app', 'vendor']) fs.cpSync(path.join(ROOT, d), path.join(B, d), { recursive:true });
  try{ execFileSync('python3', ['src/build.py', 'vendor'], { cwd:B, stdio:'pipe' }); }catch(e){ stop('the build failed: ' + String(e.stderr || e).slice(-400)); }
  return { file:path.join(B, 'app/index.html'), single:path.join(B, 'soul_architecture_360_pro.html'), name:'בנייה חדשה של src/app.html' };
}

// ---- the results. state: ok, tiny (a difference no eye can see), expected, changed (the user decides), broken (a rule), unchecked
const rule = (id, he, state, why = '', main) => { const o = R.rules.find(r => r.id === id); if(!o) R.rules.push({ id, he, state, why:why ? [why] : [] }); else { const w = ['ok', 'tiny', 'expected', 'unchecked', 'changed', 'broken']; if(w.indexOf(state) > w.indexOf(o.state)) o.state = state; if(why) o.why[main ? 'unshift' : 'push'](why); } };
const pct = x => Math.round(x*100) + '%', num = n => n.toLocaleString('en-US');

function rulesStep(A, B, files){
  const a = A.desk, b = B.desk, same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  rule('engine', 'המנוע נשאר three.js 147', b.engine === '147' ? 'ok' : 'broken', b.engine === '147' ? '' : 'עכשיו הגרסה היא ' + (b.engine || 'לא ידועה'));
  const la = Math.max(...a.shaders.map(F.spread)), lb = Math.max(...b.shaders.map(F.spread)), long = lb > Math.max(la*1.25, 2000), once = b.bodyD === 1 && b.sdfW === 1;
  rule('short', 'השיידר של הדמות קצר, כדי שהאתר לא ייפול ("הקשר הגרפי אבד")', long || !once ? 'broken' : 'ok', long || !once ? `${once ? '' : `הגוף נקרא מ-${b.bodyD + b.sdfW - 1} מקומות ולא ממקום אחד. `}אחרי פריסה: ${num(lb)} פקודות, לעומת ${num(la)} בגרסה שאישרת. הגרסה שהפילה את האתר הייתה 8,858` : `${num(lb)} פקודות אחרי פריסה`);
  if(!Array.isArray(b.torus)) rule('torus', RULE.torus, 'broken', 'הטורוס לא נמצא');
  // the moment at which the pulse is at every point, on average: --expect torus does not cover it
  else { const near = (x, y) => Math.abs(x - y) <= .005*Math.max(1, Math.abs(x)), good = a.torus.every((t, i) => !b.torus[i] || t.when.every((x, k) => near(x, b.torus[i].when[k]))); rule('meeting', 'נקודת המפגש של דופק הטורוס במקומה', good ? 'ok' : 'broken', good ? '' : 'הרגעים שבהם הפעימה עוברת בכל נקודה השתנו, ולכן נקודת המפגש זזה'); }
  const v = b.vortex; rule('vortex', 'הוורטקס: 12 צינורות אור, והאור זורם בהם בספירלה', v.tubes === 12 && v.asLines && v.column ? 'ok' : 'broken', v.tubes === 12 && v.asLines && v.column ? '' : `נמצאו ${v.tubes} צינורות${v.column ? '' : ', ועמוד האור חסר'}`);
  if(v.points > a.vortex.points*1.5) rule('vortex', '', 'broken', `יש בו ${num(v.points)} נקודות במקום ${num(a.vortex.points)}: הוא הופך לענן של חלקיקים`);
  if(!(b.egg.down && b.egg.up)) rule('egg', 'ביצת הזהב: האור יורד מבחוץ ועולה בציר', a.egg.down && a.egg.up ? 'broken' : 'unchecked', 'בקוד כבר לא רואים שהאור יורד מבחוץ ועולה בציר. צריך לבדוק את הכיוון בעין');
  rule('blessing', 'שדות הברכה: שבע מעטפות, בלי גופים', b.blessing.fields === 7 && !b.blessing.bodies ? 'ok' : 'broken', b.blessing.fields === 7 && !b.blessing.bodies ? '' : `${b.blessing.fields} שדות, ${b.blessing.bodies} גופים בתוכם`);
  const PROP = { walls:'מעטפות', bodies:'גופים', op:'עמעום' };
  for(const k in a.layers){ const x = a.layers[k], y = b.layers[k], he = x.name || k; if(!y){ rule('dimming', RULE.dimming, 'broken', `השכבה "${he}" חסרה`); continue; }
    for(const q in PROP) if(x[q] !== y[q]) rule('dimming', RULE.dimming, EXPECT.includes('walls') || LAYERS.includes(k) ? 'expected' : 'broken', `השכבה "${he}", ${PROP[q]}: ${x[q]} ← ${y[q]}`);
    if(x.lines && y.lines && x.lines.some((v, i) => v !== null && y.lines[i] !== null && v !== y.lines[i])) rule('grid', RULE.grid, EXPECT.includes('grid') ? 'expected' : 'broken', `השכבה "${he}": ` + ['אור הקווים', 'אטימות הקווים', 'הקווים האלכסוניים'].flatMap((n, i) => x.lines[i] === y.lines[i] ? [] : [`${n} ${x.lines[i]} ← ${y.lines[i]}`]).join(', ')); }
  const df = Object.keys(a.defaults).filter(k => !same(a.defaults[k], b.defaults[k])), sl = Object.keys(a.sliders).filter(k => a.sliders[k] !== b.sliders[k]);
  rule('dimming', RULE.dimming, df.length || sl.length ? 'broken' : 'ok', df.length || sl.length ? 'השתנה: ' + [...df.map(k => `${k}: ${a.defaults[k]} ← ${b.defaults[k]}`), ...sl.map(k => `המחוון ${k}: ${a.sliders[k]} ← ${b.sliders[k]}`)].slice(0, 6).join(', ') : '');
  const NAMES = ['רגילה', 'גבוהה', 'גבוהה במיוחד'], low = []; for(const [d, x, y] of [['מחשב', a, b], ['טלפון', A.phone, B.phone]]) x.sharp.forEach((q, i) => { const w = y.sharp[i]; if(!w || w.start < q.start - .01 || w.max < q.max - .01 || w.min < q.min - .01) low.push(`${d}, איכות ${NAMES[i]}: ${q.start}/${q.min} ← ${w ? w.start + '/' + w.min : 'חסרה'}`); else if(w.slow < q.slow || w.up < q.up) low.push(`${d}, איכות ${NAMES[i]}: החדות יורדת מוקדם יותר, או חוזרת מאוחר יותר`); });
  for(const [d, x, y] of [['מחשב', A.visit.desk, B.visit.desk], ['טלפון', A.visit.phone, B.visit.phone]]) if(!y.errs.length && (y.sharp.length !== x.sharp.length || x.sharp.some((v, i) => y.sharp[i] < v - .01))) low.push(`${d}, כמו שמבקר רואה: החדות מתחילה ב-${y.sharp[0]} במקום ב-${x.sharp[0]}, יורדת בהאטה עד ${Math.min(...y.sharp)} במקום עד ${Math.min(...x.sharp)}, וחוזרת אחריה ל-${y.sharp[y.sharp.length-1]} במקום ל-${x.sharp[x.sharp.length-1]}`);
  const dev = F.deviceWords(files.b).filter(w => !F.deviceWords(files.a).includes(w));
  rule('sharp', 'החדות לא יורדת, ואין תצוגה לפי כרטיס המסך', low.length || dev.length || (a.antialias && !b.antialias) ? 'broken' : 'ok', [low.join('. '), dev.length ? 'הקוד החדש שואל איזה כרטיס מסך או מכשיר זה: ' + dev.join(', ') : '', a.antialias && !b.antialias ? 'החלקת הקצוות כבויה' : ''].filter(Boolean).join('. '));
  const gone = Object.keys(a.buttons).filter(k => !(k in b.buttons)), named = Object.keys(a.buttons).filter(k => k in b.buttons && a.buttons[k] !== b.buttons[k]), extra = Object.keys(b.buttons).filter(k => !(k in a.buttons));
  const ta = F.texts(files.a), tb = F.texts(files.b), lost = [...ta].filter(x => !tb.has(x)), more = [...tb].filter(x => !ta.has(x));
  rule('texts', 'הכפתורים, הפעולות והטקסטים נשארים', gone.length ? 'broken' : named.length || lost.length ? EXPECT.includes('panel') ? 'expected' : 'changed' : 'ok', [gone.length ? 'כפתורים שנעלמו: ' + gone.map(k => a.buttons[k] || k).slice(0, 6).join(', ') : '', named.length ? 'שם אחר: ' + named.map(k => `"${a.buttons[k]}" ← "${b.buttons[k]}"`).slice(0, 4).join(', ') : '', lost.length ? `${lost.length} טקסטים שונו או נמחקו, למשל: "${lost[0].slice(0, 80)}"` : '', extra.length ? 'כפתורים חדשים: ' + extra.map(k => b.buttons[k] || k).slice(0, 6).join(', ') : ''].filter(Boolean).join('. '));
  if(more.length && !lost.length) R.notes.push(`${more.length} טקסטים חדשים, למשל: "${more[0].slice(0, 80)}"`);
  R.count = P.PARTS.filter(q => a.count[q.part] && q.part !== 'aura').map(q => { const x = a.count[q.part], y = b.count[q.part] || { tri:0, line:0, pt:0 }, px = A.phone.count[q.part], py = B.phone.count[q.part] || y; return { part:q.part, he:q.he, a:x, b:y, less:['tri', 'line', 'pt'].some(k => y[k] < x[k]*.98 || py[k] < px[k]*.98), more:['tri', 'line', 'pt'].some(k => y[k] > x[k]*1.1 + 10) }; });
  const less = R.count.filter(c => c.less), KIND = { tri:'משולשים', line:'קווים', pt:'נקודות' }; rule('amount', 'אותה כמות של פרטים: משולשים, קווים ונקודות', 'ok');
  for(const c of less) rule('amount', '', EXPECT.includes(c.part) || (c.part === 'figure' && FIG.length) ? 'expected' : 'changed', `${c.he}: ` + (Object.keys(KIND).filter(k => c.b[k] < c.a[k]*.98).map(k => `${num(c.a[k])} ← ${num(c.b[k])} ${KIND[k]}`).join(', ') || 'פחות, בטלפון'));
  const sizeA = fs.statSync(files.a).size, sizeB = fs.statSync(files.b).size, total = (c, k) => P.PARTS.reduce((n, q) => n + (['blessing', 'aura'].includes(q.part) || !c[q.part] ? 0 : c[q.part][k]), 0);
  for(const [d, X, Y] of [['', a, b], [' בטלפון', A.phone, B.phone]]) for(const k in KIND){ const x = total(X.count, k), y = total(Y.count, k); R.weight.push({ he:KIND[k] + d, a:x, b:y, state:y > x*1.1 ? 'changed' : 'ok' }); }
  R.weight.push({ he:'השיידר הארוך ביותר, אחרי פריסה (פקודות)', a:la, b:lb, state:lb > la*1.25 ? 'changed' : 'ok' }, { he:'גודל הקובץ (KB)', a:Math.round(sizeA/1024), b:Math.round(sizeB/1024), state:sizeB > sizeA*1.15 ? 'changed' : 'ok' });
}

const LOST = () => __soul.R.getContext().isContextLost(), VISIT = { desk:{ w:1920, h:1080 }, phone:{ w:390, h:844, phone:true, dpr:3 } }, PANEL = { desk:{ w:1280, h:860 }, phone:{ w:390, h:844, phone:true } };
// The approved version is drawn once and remembered, so that the next check takes half the time. The key holds everything the picture depends on: the file, these scripts and the browser.
function memory(file, browser, sizes){
  const key = crypto.createHash('sha256').update(fs.readFileSync(file)).update(fs.readFileSync(path.join(__dirname, 'page.cjs'))).update(fs.readFileSync(path.join(__dirname, 'facts.cjs'))).update(browser.version()).digest('hex').slice(0, 24), dir = path.join(os.tmpdir(), 'soul-guard-memory', key), pages = {}; fs.mkdirSync(dir, { recursive:true });
  const page = dev => pages[dev] = pages[dev] || P.open(browser, file, sizes[dev]), keep = async (name, f) => { const to = path.join(dir, name); if(isFile(to)) return JSON.parse(fs.readFileSync(to, 'utf8')); const v = await f(); fs.writeFileSync(to + '.' + process.pid, JSON.stringify(v)); fs.renameSync(to + '.' + process.pid, to); return v; };
  return { page, visit:dev => keep('visit_' + dev, () => P.visit(browser, file, VISIT[dev])), panel:dev => keep('panel_' + dev, () => P.panel(browser, file, PANEL[dev])),
    ask:(dev, f, x) => keep(crypto.createHash('sha1').update(dev + f + JSON.stringify(x ?? null)).digest('hex'), async () => { const p = await page(dev), v = await p.evaluate(f, x); if(await p.evaluate(LOST)) throw Error('the approved version lost its picture on this machine: run the check again'); return v; }), about:() => keep('about', async () => { const p = await page('desk'); return { missing:p.missing, errs:p.errs, ...await p.evaluate(() => { const L = {}, size = {}; for(const h of __soul.shells){ L[h.t.id] = h.t.name; size[h.t.id] = Math.max(...h.t.r); } return { layers:L, size }; }) }; }) };
}

// ---- pictures. Runs in an empty page: how two pictures differ, and a picture of the difference
async function compare([u, w]){
  const im = async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently:true }); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height); };
  const A = await im(u), B = await im(w), W = A.width, H = A.height, a = A.data, b = B.data; if(B.width !== W || B.height !== H) return { size:[W, H, B.width, B.height] };
  const lum = (d, i) => (d[i] + d[i+1] + d[i+2])/3, BL = 20, cells = new Float64Array(Math.ceil(W/BL)*Math.ceil(H/BL)), D = new ImageData(W, H); let sum = 0, worst = 0, over = 0, la = 0, lb = 0, da = 0, db = 0, abs = 0, lit = 0, some = 0, hue = 0;
  for(let y = 0; y < H; y++) for(let x = 0; x < W; x++){ const i = (y*W + x)*4, e = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i+1] - b[i+1]), Math.abs(a[i+2] - b[i+2])), p = lum(a, i), q = lum(b, i); sum += e; if(e > worst) worst = e; if(e > 8) over++; if(p > 6 || q > 6) lit++; const tone = Math.abs(p - q) < e*.35; if(e > 3){ some++; if(tone) hue++; } la += p; lb += q; abs += Math.abs(p - q);
    cells[((y/BL) | 0)*Math.ceil(W/BL) + ((x/BL) | 0)] += e/(BL*BL); if(x + 1 < W && y + 1 < H){ da += Math.abs(p - lum(a, i + 4)) + Math.abs(p - lum(a, i + W*4)); db += Math.abs(q - lum(b, i + 4)) + Math.abs(q - lum(b, i + W*4)); }
    const g = p*.22, s = Math.min(1, e/60); D.data[i] = g + ((tone ? 80 : q > p ? 40 : 255) - g)*s; D.data[i+1] = g + ((tone ? 165 : q > p ? 235 : 60) - g)*s; D.data[i+2] = g + ((tone ? 255 : q > p ? 130 : 60) - g)*s; D.data[i+3] = 255; }
  const c = document.createElement('canvas'); c.width = W; c.height = H; const jpg = d => { c.getContext('2d').putImageData(d, 0, 0); return c.toDataURL('image/jpeg', .82); }, J = { a:jpg(A), b:jpg(B), map:jpg(D) }, n = W*H;
  return { mean:sum/n, worst, over:100*over/n, local:Math.max(...cells), light:la ? lb/la : 1, detail:da ? db/da : 1, moved:la ? abs/la : 0, hue:some ? hue/some : 0, spread:lit ? some/lit : 0, la:la/n, lb:lb/n, map:c.toDataURL('image/png'), J };
}
// near: the light that a part adds to the others also changes a little when only the others change, so there only a clear change of the part itself counts
const NEAR = { over:[.9, 1.15, .3], grid:[.97, 1.04, .03] };
// a rule is broken when its part got weaker, stronger or moved; a trace that is the same in light, detail and place is a change for the user to decide
const trace = c => !c.size && Math.abs(c.light - 1) < .015 && Math.abs(c.detail - 1) < .015 && c.moved < .008 && c.worst < 40;
const grade = (c, near) => near && !c.size && c.light > near[0] && c.light < near[1] && c.moved < near[2] ? 'ok' : c.size ? 'changed' : c.worst <= 3 ? 'ok' : c.local < 1.2 && c.over < .02 ? 'tiny' : 'changed';
const words = c => { if(c.size) return 'גודל התמונה השתנה'; if(c.la > .05 && c.lb < c.la*.05) return 'נעלם'; const w = []; if(c.light < .95) w.push(`האור ירד ל-${pct(c.light)}`); if(c.light > 1.05) w.push(`האור עלה ל-${pct(c.light)}`); if(c.detail < .95) w.push(`הקווים והפרטים ירדו ל-${pct(c.detail)}`); if(c.detail > 1.05) w.push(`הקווים והפרטים עלו ל-${pct(c.detail)}`); if(c.hue > .6 && c.spread > .1) w.push(w.length ? 'וגם הגוון השתנה' : 'הגוון השתנה, והאור נשאר'); if(!w.length) w.push(c.moved > .08 ? 'הצורה או המקום השתנו' : c.spread < .1 ? 'שינוי קל, במקום אחד' : 'שינוי קל'); return w.join(', '); };
const save = (n, u) => { fs.writeFileSync(path.join(OUT, 'pics', n + '.png'), Buffer.from(u.split(',')[1], 'base64')); return 'pics/' + n + '.png'; };

// Several browsers work side by side, each with both versions. A picture does not depend on what was shown before it, so it does not matter who draws it.
async function picturesStep(lanes, about){
  const but = LAYERS.join('+') || null, without = [...EXPECT.filter(k => k !== 'grid' && k !== 'panel' && k !== 'figure'), ...(but ? ['layer:' + but] : [])], lines = EXPECT.includes('grid'), jobs = [], res = [];
  const PART = ([v, k, but]) => { G.look(v); return G.part(k, v.over, but); }, LOOK = v => { G.look(v); return G.url(); }, REST = ([v, o]) => { G.look(v); return G.url(o); }, HAS = he => [...document.querySelectorAll('button')].some(e => e.textContent.includes(he));
  const both = async (l, dev, f, x) => { const [u, v] = await Promise.all([l.old.ask(dev, f, x), l.now[dev]().then(async p => { const v = await p.evaluate(f, x); if(await p.evaluate(LOST)) R.lost = true; return v; })]); return { u, v, c:await l.tool.evaluate(compare, [u, v]) }; };
  for(const dev of ['desk', 'phone']){ const ph = dev === 'phone', D = ph ? 'טלפון: ' : '';
    for(const q of P.PARTS){ if(ph && !['torus', 'vortex', 'grid', 'figure', 'egg'].includes(q.part)) continue;
      if(q.part !== 'grid' && (about.old.includes(q.part) || about.now.includes(q.part))){ if(!ph) jobs.push({ q, D, lost:!about.old.includes(q.part) }); continue; }
      q.views.forEach((v, i) => { if(!ph || v.over || i < (q.part === 'grid' ? 2 : 1)) jobs.push({ q, v, i, D, ph, run:l => both(l, dev, PART, [v, q.part, ['walls', 'grid'].includes(q.part) ? but : null]) }); }); }
    // a layer that was meant to change, alone: from outside and from inside. The distance comes from the approved version, so a layer that grew is seen to grow
    if(!ph) for(const id of LAYERS) for(const [i, view, k] of [[0, 'מבחוץ', 5], [1, 'מבפנים', .8]]) { const v = { he:view, d:+(about.size[id]*k).toFixed(2), ph:1.3 }; jobs.push({ q:{ part:'layer:' + id, he:`השכבה "${about.layers[id]}"` }, v, i, D, ph, run:l => both(l, dev, PART, [v, 'layer:' + id, null]) }); }
    for(const w of P.LOOKS) if(!ph || ['opening', 'together', 'near', 'body', 'noflow'].includes(w.id)) { const v = ph && w.dp ? { ...w, d:w.dp } : w; jobs.push({ v, D, ph, run:async l => { const r = await both(l, dev, LOOK, v); const off = [...without, ...(FIG.includes(skinOf(v)) ? ['figure'] : [])]; if((off.length || lines) && grade(r.c) === 'changed') r.rest = (await both(l, dev, REST, [v, { without:off, lines }])).c;
      if(v.button && !ph && await l.old.ask(dev, HAS, v.button)){ const base = await (await l.now[dev]()).evaluate(LOOK, { ...v, js:v.base }); r.works = grade(await l.tool.evaluate(compare, [r.v, base])) === 'changed'; } return r; } }); } }
  for(const dev of ['desk', 'phone']) jobs.push({ panel:dev, ph:dev === 'phone', run:async l => { const [a, b] = await Promise.all([l.old.panel(dev), l.now.panel(dev)]), out = []; for(let i = 0; i < a.length; i++) out.push({ u:a[i], v:b[i], c:await l.tool.evaluate(compare, [a[i], b[i]]) }); return out; } });
  // the torus by itself, on the new version: a star that is the same when it is turned by 36 degrees, lines that do not sway, and movement also in "without flow"
  if(!about.now.includes('torus')) jobs.push({ torus:true, run:async l => { const T = await (await l.now.desk()).evaluate(() => { const top = { d:30, ph:.06 }, u = (t, way, off) => { G.look({ ...top, t, js:(off ? "click('tNoFlow');" : '') + `s.setTorus(true,'${way}')` }); return G.url({ only:'torus' }); }; const a = u(20, 'both'), later = u(29, 'both'), still = u(20, 'both', true), moved = u(21.5, 'both', true), with_ = u(21.5, 'both');
      G.look({ ...top, t:20, js:"S.flow=false; s.setTorus(true,'up')" }); const s = __soul, star = G.url({ only:'torus' }); s.torObjs.forEach(o => { o.g.rotation.y += Math.PI/5; }); const turned = G.url({ only:'torus' }); s.torObjs.forEach(o => { o.g.rotation.y -= Math.PI/5; }); return { a, later, still, moved, with_, star, turned }; });
      const c = {}; for(const [k, x, y] of [['sway', T.a, T.later], ['stands', T.still, T.moved], ['flow', T.moved, T.with_], ['star', T.star, T.turned]]) c[k] = await l.tool.evaluate(compare, [x, y]); return c; } });
  // the first picture of every page is slow (its shaders are built then), so one browser starts with the phone and the others help it only at the end
  const run = jobs.map((j, k) => k).filter(k => jobs[k].run), desk = run.filter(k => !jobs[k].ph), phone = run.filter(k => jobs[k].ph), all = run.length; let n = 0, told = 0;
  await Promise.all(lanes.map(async (l, i) => { for(;;){ const k = i === 0 && lanes.length > 1 ? phone.shift() ?? desk.shift() : desk.shift() ?? phone.shift(); if(k === undefined) return; res[k] = await jobs[k].run(l); const done = Math.floor(100*++n/all); if(done >= told + 25 && done < 100){ told = done; say(`pictures: ${done}%`); } } }));

  // the page around the model; a picture of another height (a longer panel) is a change too
  jobs.forEach((j, k) => { if(!j.panel) return; res[k].forEach((r, i) => { const he = j.ph ? ['טלפון: הכפתורים והשמות', 'טלפון: התפריט פתוח'][i] : 'התפריט, הכפתורים והשמות', id = `${j.ph ? 'phone_' : ''}panel${i}`, st = grade(r.c), c = r.c.size ? { map:null } : r.c;
    R.looks.push({ id, he, look:null, ph:true, state:st === 'changed' && EXPECT.includes('panel') ? 'expected' : st, say:st === 'changed' ? r.c.size ? 'התפריט נעשה ארוך או קצר יותר' : 'המראה של העמוד השתנה' : '', light:1, detail:1, worst:c.worst, before:save(id + '_before', r.u), after:save(id + '_after', r.v), map:c.map ? save(id + '_map', c.map) : null, beforeJ:r.c.J ? r.c.J.a : r.u, afterJ:r.c.J ? r.c.J.b : r.v, mapJ:r.c.J ? r.c.J.map : null }); }); });
  jobs.forEach((j, k) => { if(j.panel) return; const r = res[k], { q, v, i, D, ph } = j, keep = id => ({ before:save(id + '_before', r.u), after:save(id + '_after', r.v), map:r.c.map ? save(id + '_map', r.c.map) : null, ...(r.c.J ? { beforeJ:r.c.J.a, afterJ:r.c.J.b, mapJ:r.c.J.map } : {}) });
    if(j.torus){ const c = r; rule('torus', RULE.torus, c.star.moved < .2 ? 'ok' : 'broken', c.star.moved < .2 ? '' : 'הכוכב לא מדויק: אחרי סיבוב של 36 מעלות הוא לא חוזר לאותה תמונה', true); rule('torus', '', c.sway.moved < .03 ? 'ok' : 'broken', c.sway.moved < .03 ? '' : 'הקווים מתנדנדים: נשימה שלמה אחר כך הם לא חוזרים לאותו מקום', true);
      return rule('buttons', RULE.buttons, c.stands.moved > .05 && c.flow.moved < .03 ? 'ok' : 'broken', c.stands.moved > .05 ? c.flow.moved < .03 ? '' : 'ב"בלי זרימה" הטורוס נע אחרת מהרגיל' : 'ב"בלי זרימה" הטורוס עומד במקום'); }
    if(q && !r){ const say = j.lost ? 'החלק לא נמצא בגרסה החדשה' : 'אי אפשר לבדוק אותו לבד: הגרסה שאישרת ישנה מדי'; R.parts.push({ part:q.part, he:q.he, view:'', state:j.lost ? 'broken' : 'unchecked', say }); if(j.lost || q.rule) rule(q.rule || 'whole', q.rule ? RULE[q.rule] : 'כל החלקים קיימים', j.lost ? 'broken' : 'unchecked', q.he + ': ' + say); return; }
    const c = r.c; let st = grade(c, v.over ? NEAR.over : q && q.part === 'grid' && EXPECT.includes('walls') ? NEAR.grid : null);
    if(q){ const empty = !c.size && c.la < .05 && c.lb < .05; if(empty) st = 'unchecked'; else if(st === 'changed') st = (q.part === 'figure' ? FIG.includes(skinOf(v)) : EXPECT.includes(q.part)) || q.part.startsWith('layer:') || (q.part === 'blessing' && LAYERS.includes('bracha')) ? 'expected' : q.rule && !trace(c) ? 'broken' : 'changed';
      const say = empty ? 'התמונה ריקה בשתי הגרסאות, לא נבדק' : st === 'ok' ? '' : st === 'tiny' ? 'הבדל שאי אפשר לראות' : words(c) + (st === 'broken' && /^שינוי קל/.test(words(c)) ? ` (האור ${(c.light*100).toFixed(1)}%, הפרטים ${(c.detail*100).toFixed(1)}%, זז ${(c.moved*100).toFixed(1)}%)` : '');
      R.parts.push({ part:q.part, he:D + q.he + (but && ['walls', 'grid'].includes(q.part) ? ' (בלי מה שביקשת לשנות)' : ''), view:v.he, look:v, but:['walls', 'grid'].includes(q.part) ? but : null, state:st, say, light:c.light, detail:c.detail, moved:c.moved, worst:c.worst, ph, ...keep(`${ph ? 'phone_' : ''}${q.part.replace(':', '_')}${i}`) }); if(q.rule) rule(q.rule, RULE[q.rule], st, st === 'ok' || st === 'tiny' ? '' : `${D}${v.he}: ${say}`); return; }
    const id = (ph ? 'phone_' : '') + 'look_' + v.id, pics = keep(id); let say = st === 'changed' ? words(c) : st === 'tiny' ? 'הבדל שאי אפשר לראות' : '';
    if(!c.size && c.la < 2 && c.lb < 2) st = 'unchecked', say = 'התמונה ריקה בשתי הגרסאות'; else if(!c.size && c.lb < 1) st = 'broken', say = 'התמונה ריקה בגרסה החדשה';
    else if(r.rest){ if(grade(r.rest) !== 'changed') st = 'expected', say = 'השתנה רק מה שביקשת. ' + say; else { say = 'גם בלי החלקים שביקשת לשנות: ' + words(r.rest); if(r.rest.map){ pics.map = save(id + '_map', r.rest.map); pics.mapJ = r.rest.J.map; } } }
    R.looks.push({ id:v.id, he:D + v.he, look:v, ph, state:st, say, light:c.light, detail:c.detail, worst:c.worst, mean:c.mean ?? 99, ...pics }); if('works' in r) rule('buttons', RULE.buttons, r.works ? 'ok' : 'broken', r.works ? '' : `"${v.button}" לא משנה את התמונה`); });
  // all the layers were meant to change, so the full pictures can not tell the walls from their grid lines: when the lines are broken, no full picture counts as "only what you asked"
  if(EXPECT.includes('walls') && R.rules.some(r => r.id === 'grid' && r.state === 'broken')) for(const x of R.looks) if(x.state === 'expected' && !/panel/.test(x.id)) x.state = 'changed', x.say = 'אולי לא רק מה שביקשת, כי גם קווי הרשת השתנו. ' + x.say.replace('השתנה רק מה שביקשת. ', '');
  { const f = R.rules.find(r => r.id === 'figure'), kept = Object.keys(SKINS).filter(k => R.parts.some(x => x.part === 'figure' && skinOf(x.look) === k) && R.parts.every(x => x.part !== 'figure' || skinOf(x.look) !== k || ['ok', 'tiny'].includes(x.state))); if(f && !['ok', 'tiny'].includes(f.state) && kept.length) R.kept = [`הדמות ${kept.map(k => SKINS[k]).join(' ו')}`], f.kept = `נשמרה ${kept.map(k => SKINS[k]).join(' ו')}`; }
  R.still = [...(EXPECT.includes('figure') ? [] : FIG).map(k => 'figure:' + k), ...EXPECT, ...LAYERS.map(id => 'layer:' + id)].filter(k => k === 'panel' ? !R.looks.some(x => /panel/.test(x.id) && x.state === 'expected') : !R.parts.some(x => (k.startsWith('figure:') ? x.part === 'figure' && skinOf(x.look) === k.slice(7) : x.part === k) && x.state === 'expected')).map(k => k.startsWith('figure:') ? 'הדמות ' + SKINS[k.slice(7)] : k === 'panel' ? 'התפריט והכפתורים' : k.startsWith('layer:') ? `השכבה "${about.layers[k.slice(6)]}"` : P.PARTS.find(q => q.part === k).he);
}
const RULE = { torus:'שדה הטורוס: כוכב מדויק וחזק', vortex:'הוורטקס: 12 צינורות אור, והאור זורם בהם בספירלה', grid:'קווי הרשת על המעטפות חזקים', figure:'הדמות: כל הפרטים, בעור, בזהב ובזכוכית', egg:'ביצת הזהב: האור יורד מבחוץ ועולה בציר', blessing:'שדות הברכה: שבע מעטפות, בלי גופים', dimming:'השכבות: אותו מראה, אותו עמעום ואותן ברירות מחדל', buttons:'הכפתורים "צבעים בהירים וזוהרים", "ניגודיות גבוהה", "בלי זרימה" ו"כתר זהב" עובדים' };

// the pictures for the user: twice as sharp, only of what changed. First what is broken, then what he did not ask for; the parts before the full pictures
const ORDER = x => ['broken', 'changed', 'expected'].indexOf(x.state)*2 + (x.part ? 0 : 1);
async function bigPictures(lanes, only = 6){
  const list = [...R.parts, ...R.looks].filter(x => ['broken', 'changed', 'expected'].includes(x.state) && x.before && !x.ph && x.look), seen = {}, pick = list.filter(x => { const k = x.part || x.id; seen[k] = (seen[k] || 0) + 1; return seen[k] === 1; }).sort((a, b) => ORDER(a) - ORDER(b) || (b.mean || 0) - (a.mean || 0)).slice(0, only).flatMap(x => [[x, 'before'], [x, 'after']]);
  const f = ([v, part, but]) => { const R = __soul.R; R.setPixelRatio(2); G.look(v); if(part) G.part(part, v.over, but); else G.url(); const u = [G.canvas.toDataURL('image/png'), G.canvas.toDataURL('image/jpeg', .88)]; R.setPixelRatio(1); __step(0); return u; };
  await Promise.all(lanes.map(async l => { while(pick.length){ const [x, k] = pick.shift(), y = [x.look, x.part ?? null, x.but ?? null], u = await (k === 'before' ? l.old.ask('desk', f, y) : (await l.now.desk()).evaluate(f, y)); x[k + 'Big'] = save(`big_${(x.part || x.id).replace(':', '_')}_${k}`, u[0]); x[k + 'J'] = u[1]; } }));
}

// ---- the tests of the repository, a few at a time
const FAST = [['torus_shape'], ['grid_lines'], ['lost_context'], ['lost_context', { MOBILE:'1' }], ['lost_context', { BACK:'1' }], ['figure_flows'], ['look_and_names'], ['damages', { ONLY:'folder,groups,tour,leave' }], ['damages', { ONLY:'rest,names,repair,older,forms' }], ['elements', { ONLY:'folder,together,tour,rest' }], ['elements', { ONLY:'names,treat,tools,still,older' }]];
const SLOW = [['elements', { ONLY:'calm' }], ...['fields_torus', 'creator_views', 'creator_quality', 'history_journeys'].flatMap(n => [[n], [n, { MOBILE:'1' }]])];
const testName = ([n, e = {}]) => n + (e.MOBILE ? ' (טלפון)' : '') + (e.ONLY ? ` (${e.ONLY})` : '');
async function testsStep(file){
  const dir = ROOT && path.join(ROOT, 'tests/ui'); if(!dir || !fs.existsSync(dir)){ R.tests.push({ he:'חבילות הבדיקה', state:'unchecked', say:'לא נמצאה התיקייה tests/ui' }); return; }
  const list = FULL ? [...FAST, ...SLOW] : [...FAST], lanes = Math.max(1, Math.min(3, os.cpus().length - 1));
  // a suite whose parts have other names now would run nothing and still say that all is well
  const parts = n => { try{ return fs.readFileSync(path.join(dir, n + '.js'), 'utf8').match(/^run\(\{([^}]*)\}/m)[1].split(',').map(x => x.trim()).filter(Boolean); }catch(e){ return []; } };
  for(const n of new Set([...FAST, ...SLOW].filter(t => t[1] && t[1].ONLY).map(t => t[0]))){ const mine = [...FAST, ...SLOW].filter(t => t[0] === n).flatMap(t => t[1].ONLY.split(',')), its = parts(n), off = [...its.filter(x => !mine.includes(x)), ...mine.filter(x => !its.includes(x))]; if(off.length) R.tests.push({ he:n, state:'unchecked', say:`הרשימה בסקריפט לא מתאימה לחלקים של הבדיקה: ${off.join(', ')}` }); }
  const one = t => new Promise(done => { const [n, e = {}] = t, f = path.join(dir, n + '.js'); if(!fs.existsSync(f)){ R.tests.push({ he:testName(t), state:'unchecked', say:'הקובץ לא נמצא' }); return done(); } const p = spawn('node', [f, file], { env:{ ...process.env, ...e } }), t0 = Date.now(); let o = ''; p.stdout.on('data', d => { o += d; }); p.stderr.on('data', d => { o += d; }); const lim = setTimeout(() => { o += '\nTIMEOUT'; p.kill('SIGKILL'); }, FULL ? 45*60e3 : 12*60e3);
    p.on('close', code => { clearTimeout(lim); const fails = o.split('\n').filter(l => /^FAIL/.test(l)), late = /TIMEOUT$/.test(o.trim()), passed = (o.match(/^PASS/gm) || []).length, none = code === 0 && passed < 2; R.tests.push({ he:testName(t), state:none ? 'unchecked' : code === 0 ? 'ok' : late ? 'unchecked' : 'broken', say:none ? 'לא בדקה כלום' : code === 0 ? `${passed} בדיקות עברו` : late ? 'לא הסתיימה בזמן' : fails.slice(0, 3).join(' | ').slice(0, 400) || o.slice(-300) }); say(`${testName(t)}: ${code === 0 ? 'עבר' : late ? 'לא הסתיים בזמן' : 'נכשל'} (${Math.round((Date.now() - t0)/1000)}s)`); done(); }); });
  await Promise.all(Array.from({ length:lanes }, async () => { while(list.length) await one(list.shift()); })); if(!FULL) R.skipped = SLOW.map(testName);
}

(async () => {
  const old = approved(), now = fresh(); Object.assign(R, { approved:old.name, fresh:now.name, date:new Date().toISOString().slice(0, 16).replace('T', ' ') }); say(`approved: ${old.name}  |  new: ${now.name}`);
  const files = { a:old.file, b:now.file }, sA = P.prepare(old.file, path.join(OUT, 'a.html')), sB = P.prepare(now.file, path.join(OUT, 'b.html'), old.file); R.identical = fs.readFileSync(old.file).equals(fs.readFileSync(now.file)); if(R.identical) R.notes.push('שני הקבצים זהים לגמרי, עד התו האחרון');
  if(R.offline) rule('source', 'ההשוואה היא לאתר החי של עכשיו', 'unchecked', 'לא היה חיבור ל-GitHub, ולכן זה העותק האחרון ששמור כאן');
  // which file was checked, so that exactly this file is uploaded
  const sum = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); R.checked = sum(now.file); if(!arg('new')) for(const f of ['app/index.html']){ const g = path.join(ROOT, f); if(!isFile(g) || sum(g) !== R.checked) R.notes.push(`הקובץ ${f} שבתיקייה עוד לא נבנה מהקוד הזה. לפני העלאה: python3 src/build.py vendor`); }
  const PHONE = { w:300, h:540, phone:true }, SIZE = { desk:{}, phone:PHONE, sharpDesk:{ w:2560, h:1440 }, sharpPhone:{ w:390, h:844, phone:true, dpr:3 } }, errs = new Set(), LANES = Math.max(1, Math.min(4, os.cpus().length));
  const lanes = await Promise.all(Array.from({ length:LANES }, async () => { const browser = await P.launch(), open = {}, get = dev => open[dev] = open[dev] || P.open(browser, sB, { ...SIZE[dev], onError:e => errs.add(e) }); return { browser, old:memory(sA, browser, SIZE), now:{ desk:() => get('desk'), phone:() => get('phone'), sharpDesk:() => get('sharpDesk'), sharpPhone:() => get('sharpPhone'), visit:dev => P.visit(browser, sB, VISIT[dev]), panel:dev => P.panel(browser, sB, { ...PANEL[dev], onError:e => errs.add(e) }) }, tool:await (await browser.newContext()).newPage() }; }));
  const L = k => lanes[k % LANES], b = await P.open(L(0).browser, sB).catch(e => { R.dead = e.message; });
  if(!b) rule('works', 'המודל נפתח', 'broken', 'הגרסה החדשה לא נפתחה: ' + R.dead.slice(0, 200));
  else {
    b.errs.forEach(e => errs.add(e)); const about = await L(1).old.about();
    for(const [i, x] of LAYERS.entries()){ const id = about.layers[x] ? x : Object.keys(about.layers).find(k => about.layers[k] === x); if(!id) stop(`--expect: there is no layer ${x}. The layers: ${Object.entries(about.layers).map(([k, v]) => `${k} (${v})`).join(', ')}`); LAYERS[i] = id; }
    if(EXPECT.includes('walls')) say('--expect walls lets every layer change. For one layer write walls:<layer>, and the others stay strict');
    if(STEPS.includes('rules')){ const now = async (l, s) => (await l.now[s]()).evaluate(F.inPage), [da, qa, db, qb] = await Promise.all([L(0).old.ask('sharpDesk', F.inPage), L(1).old.ask('sharpPhone', F.inPage), now(L(2), 'sharpDesk'), now(L(3), 'sharpPhone')]);
      const [va, wa, vb, wb] = await Promise.all([L(0).old.visit('desk'), L(1).old.visit('phone'), L(2).now.visit('desk'), L(3).now.visit('phone')]); about.errs.push(...va.errs, ...wa.errs); [...vb.errs, ...wb.errs].forEach(e => errs.add('כמו שמבקר פותח: ' + e)); about.errs.push(...about.errs.map(e => 'כמו שמבקר פותח: ' + e));
      rulesStep({ desk:da, phone:qa, visit:{ desk:va, phone:wa } }, { desk:db, phone:qb, visit:{ desk:vb, phone:wb } }, files); R.ran.push('rules'); say('rules read'); }
    if(STEPS.includes('pictures')){ await picturesStep(lanes, { old:about.missing, now:b.missing, layers:about.layers, size:about.size }); R.ran.push('pictures'); say('pictures compared'); await bigPictures(lanes); }
    if(STEPS.includes('pictures')){ const TAG = { broken:'נשבר', changed:'לא ביקשת', expected:'כמו שביקשת' }, L = [...R.parts, ...R.looks].filter(x => x.beforeBig && x.afterBig).sort((a, b) => ORDER(a) - ORDER(b) || (b.mean || 0) - (a.mean || 0)), panel = R.looks.filter(x => /panel/.test(x.id) && ['changed', 'expected'].includes(x.state)), pick = [...L.filter(x => x.part), ...L.filter(x => !x.part)].filter((x, i, all) => x.part ? i < 3 : i < Math.max(2, all.filter(y => y.part).length + 1)).slice(0, 4).sort((a, b) => ORDER(a) - ORDER(b));
      const rows = (pick.length ? pick : panel.slice(0, 1)).map(x => ({ he:x.he + (x.view ? ', ' + x.view : ''), tag:TAG[x.state], color:{ broken:'#ff7d7d', changed:'#ffc65c' }[x.state], pics:[x.beforeJ, x.afterJ] })); if(rows.length) R.send = await sheet(lanes[0].browser, ['לפני', 'אחרי'], rows, path.join(OUT, 'before-after.jpg')); }
    if(R.lost) errs.add('הקשר הגרפי אבד בזמן הציור'); const fresh = [...errs].filter(e => !about.errs.includes(e)); rule('works', 'המודל נפתח בלי שגיאות', fresh.length ? 'broken' : 'ok', fresh.slice(0, 2).join(' | '));
  }
  await Promise.all(lanes.map(l => l.browser.close())); const write = () => report(R, OUT); write();
  if(b && STEPS.includes('weight')){ if(R.identical) R.weight.push({ he:'זמן הציור', state:'ok', say:'אותו קובץ, ולכן אותה מהירות' }); else R.weight.push(...await speed.run(sA, sB, { say })); R.ran.push('weight'); say('weight measured'); write(); }
  if(b && STEPS.includes('tests')){ await testsStep(now.single); R.ran.push('tests'); write(); }
  const code = report(R, OUT); console.log('\n' + R.text + `\n\nsha256 של הקובץ שנבדק: ${R.checked}\nהדוח: ${path.join(OUT, 'report.html')}${R.send ? '\nתמונת לפני ואחרי לשליחה: ' + R.send : ''}\nתמונות: ${path.join(OUT, 'pics')}`); process.exit(code);
})().catch(e => stop(e.stack ? e.stack.slice(0, 900) : String(e)));
