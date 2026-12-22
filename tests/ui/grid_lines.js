// Checks that the grid lines on the walls of the envelopes, and the level bands on the bodies inside them, stay visible in the default look, on a computer and on a phone:
// the same moment is drawn with and without them, near the figure, among the layers of the soul, and far outside; what is measured is the light they add, relative to the light behind them.
// At brightness 2 they are held back, so that the colours do not turn white.
// The rebuilt engine had weakened them to about 40% of what they were; they were brought back to the strength of the version of 58ec150.
// usage: node tests/ui/grid_lines.js [file.html]
// Prints PASS/FAIL lines. Exit code 1 if anything failed.
const { check, open, run } = require('../sim.js');
const setup = () => { const s = window.__soul, S = s.S, w = window.__sim, draw = s.R.render; s.R.render = () => {};      // only pic() really draws
  Object.defineProperty(s.SM, 'drift', {get:() => 0, set(){}});
  S.auto = S.labels = S.creator = false; s.sync(); w.run(120, 50);
  const off = (list, f) => { const u = list.map(([o, k, v]) => [o[k], o[k].value, v]); u.forEach(([o, , v]) => { o.value = v; }); const r = f(); u.forEach(([o, v]) => { o.value = v; }); return r; };
  Object.assign(window, {
    go(d, ph = 1.3){ const O = s.O; O.th = O.tth = .55; O.ph = O.tph = ph; O.d = O.td = d; s.settle(); w.run(4, 50); O.ph = O.tph = ph; w.step(0); },
    pic(){ s.R.setClearColor(0x050820, 1); draw.call(s.R, s.scene, s.cam); const v = s.R.domElement, c = document.createElement('canvas'); c.width = v.width; c.height = v.height; const g = c.getContext('2d', {willReadFrequently:true}); g.drawImage(v, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; },
    noGrid(f){ return off(s.shells.flatMap(h => ['gn', 'gw', 'hat'].map(k => [h.u, k, 0])), f); },
    // the light that the lines add, in % of the light behind them: over the whole picture, and in the weakest of its four quarters
    add(a, b, W){ const q = [0,0,0,0], n = [0,0,0,0], H = a.length/4/W; for(let i = 0; i < a.length; i += 4){ const x = (i/4) % W, y = (i/4/W) | 0, k = (x < W/2 ? 0 : 1) + (y < H/2 ? 0 : 2), A = a[i]+a[i+1]+a[i+2], B = b[i]+b[i+1]+b[i+2]; q[k] += Math.max(0, A - B)/(B + 36); n[k]++; }
      const v = q.map((x, k) => 100*x/n[k]); return {all:+(v.reduce((x, y) => x + y)/4).toFixed(1), low:+Math.min(...v).toFixed(1)}; }}); };
// the least that is asked for at every distance: about three quarters of what the approved version gives
const MIN = {desktop:{4.6:11, 24:12.5, 130:12, 400:9.5}, phone:{4.6:13.5, 24:15.5, 130:15, 400:18}};
run([['desktop', 640, 640, {}], ['phone', 390, 700, {touch:true}]].map(([name, w, h, o]) => async b => {
  const p = await open(b, w, h, {draw:true, ...o}); await p.evaluate(setup);
  for(const d of [4.6, 24, 130, 400]){
    const r = await p.evaluate(d => { go(d); const W = __soul.R.domElement.width, a = pic(), c = noGrid(pic); return add(a, c, W); }, d);
    check(r.all > MIN[name][d] && r.low > MIN[name][d]*.6, `${name}, distance ${d}: the grid lines are clearly visible, all around the wall`, `${r.all}% light added over what is behind them, ${r.low}% in the weakest quarter`);
  }
  const pale = await p.evaluate(() => { __soul.S.bright = 2; go(130); __sim.run(60, 50); go(130); const a = pic(); let n = 0; for(let i = 0; i < a.length; i += 4) if(Math.min(a[i], a[i+1], a[i+2]) > 200) n++; return +(400*n/a.length).toFixed(1); });
  check(pale < 9, `${name}, brightness 2: the lines do not wash the colours out`, `${pale}% of the picture is pale`);
  await p.context().close();
}));
