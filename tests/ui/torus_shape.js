// Checks that the torus field keeps its exact shape and its strength, on a computer and on a phone, in both ways:
// - the loops are the ones that were approved: the same points, and the same moment of the breath at every point (so also the place where the pulses meet);
// - the star: the ten lines of each kind are the same line turned by 36 degrees, so the resting torus turned by 36 degrees gives the same picture;
// - nothing sways the lines: one whole breath later the picture is the same;
// - the light is added in full: over all the layers the torus gives nearly the light it gives over black, and the lines and the heads of the pulse are strong;
// - the light column of the vortex, along which the pulses run, is as strong below the feet as above the head, and also when it is seen from above.
// usage: node tests/ui/torus_shape.js [file.html]
// Prints PASS/FAIL lines. Exit code 1 if anything failed.
const { check, open, run } = require('../sim.js');
// for the lines and for the points: how many, then the sums of |x|, |y|, |z|, td, tu and w over all of them, and the turn round the axis from each point to the next (from the version of 58ec150)
const LOOPS = [[6000,1983.81,4627.13,1989.15,2484.63,2455.37,4687,15.39],[9600,3174.12,7403.4,3182.67,3927.43,3938.57,5894.53,7.7]];
const setup = () => { const s = window.__soul, S = s.S, w = window.__sim, draw = s.R.render; s.R.render = () => {};      // only pic() really draws
  Object.defineProperty(s.SM, 'drift', {get:() => 0, set(){}});                            // the camera's small breath stands still
  S.auto = false; S.creator = S.labels = false; s.sync(); w.run(200, 50);
  const layers = c => !s.torObjs.some(o => o.g === c) && !c.isCamera && !c.isLight, hidden = new Set();
  Object.assign(window, {
    way(d){ s.setTorus(true, d); w.run(60, 50); },
    at(ph){ for(let n = 0; n < 800; n++){ w.jump(); w.step(12.5); if(Math.abs(((s.TOR.ph - ph) % 1 + 1.5) % 1 - .5) < .0008) break; } },
    // one picture of this moment, without moving the clock: 'only' the torus on black, 'all', or all 'without' the torus
    pic(what){ const vis = s.scene.children.map(c => [c, c.visible]);
      vis.forEach(([c]) => { if(what === 'only' ? layers(c) : what === 'without' && !layers(c)) c.visible = false; });
      s.R.setClearColor(0, 1); draw.call(s.R, s.scene, s.cam); vis.forEach(([c, v]) => { c.visible = v; });
      const v = s.R.domElement, c = document.createElement('canvas'); c.width = v.width; c.height = v.height; const g = c.getContext('2d', {willReadFrequently:true}); g.drawImage(v, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; },
    turn(a){ s.torObjs.forEach(o => { o.g.rotation.y += a; }); },
    sum(a, b){ let n = 0; for(let i = 0; i < a.length; i += 4) for(let k = 0; k < 3; k++) n += b ? Math.max(0, a[i+k] - b[i+k]) : a[i+k]; return n; },
    white(a){ let n = 0; for(let i = 0; i < a.length; i += 4) if(a[i] > 250 && a[i+1] > 245 && a[i+2] > 235) n++; return n; }}); };
run([['desktop', 640, 640, {}], ['phone', 390, 700, {touch:true}]].map(([name, w, h, o]) => async b => {
  const p = await open(b, w, h, {draw:true, ...o}); await p.evaluate(setup);
  const loops = await p.evaluate(() => __soul.torObjs[0].g.children.map(c => { const a = c.geometry.attributes, P = a.position.array, s = [0,0,0,0,0,0,0], n = a.position.count;
    for(let i = 0; i < n; i++){ for(let k = 0; k < 3; k++) s[k] += Math.abs(P[i*3+k]); s[3] += a.td.array[i]; s[4] += a.tu.array[i]; s[5] += a.w.array[i]; if(i % 2 === 0) s[6] += P[i*3]*P[i*3+5] - P[i*3+2]*P[i*3+3]; } return [n, ...s.map(v => +v.toFixed(2))]; }));
  check(loops.length===2 && loops.every((l, i) => l.every((v, k) => Math.abs(v - LOOPS[i][k]) < .05)), `${name}: the loops, and the moment of the breath at every point, are the approved ones`, JSON.stringify(loops));
  const star = await p.evaluate(() => { const s = window.__soul; s.S.flow = false; way('up'); const a = pic('only'); turn(Math.PI/5); const c = pic('only'); turn(-Math.PI/5 + .1); const d = pic('only'); turn(-.1);
    s.S.flow = true; return {lit:sum(a) > 0, same:__sim.diff(a, c, 30), other:__sim.diff(a, d, 30)}; });
  check(star.lit && star.same < star.other*.02, `${name}: the star is exact: turned by 36 degrees the torus is the same`, `${star.same} pixels differ (turned by another angle: ${star.other})`);
  for(const d of ['up', 'both']){
    const r = await p.evaluate(d => { way(d); at(.2); const a = pic('only'), all = pic('all'), no = pic('without'); __sim.run(1, 50); at(.2); const c = pic('only');
      return {diff:__sim.diff(a, c, 90), lit:__sim.diff(a, new Uint8ClampedArray(a.length).fill(0).map((v, i) => i % 4 === 3 ? 255 : 0), 90), part:sum(all, no)/sum(a), white:white(a), over:white(all) - white(no)}; }, d);
    check(r.lit > (d==='up' ? 7000 : 15000), `${name}, ${d}: the lines and the heads are strong`, `${r.lit} lit pixels`);
    check(r.diff < r.lit*.06, `${name}, ${d}: a breath later the lines are in the same place`, `${r.diff} of ${r.lit} lit pixels differ`);
    check(r.part > .6, `${name}, ${d}: over all the layers the torus keeps its light`, `${(r.part*100).toFixed(0)}% of its light over black`);
    check(r.white > 550 && r.over > r.white*.9, `${name}, ${d}: the heads of the pulse are white`, `${r.over} white pixels over the layers, ${r.white} over black`);
  }
  const col = await p.evaluate(() => { const s = window.__soul, O = s.O, out = {}; s.setTorus(false); s.S.flow = false;
    for(const [k, ph] of [['side', 1.5708], ['front', 1.36], ['above', 1]]){ O.th = O.tth = .55; O.ph = O.tph = ph; O.d = O.td = 4.6; s.settle(); __sim.run(2, 50); O.ph = O.tph = ph; __sim.step(0);
      const vis = s.scene.children.map(c => [c, c.visible]); vis.forEach(([c]) => { if(!(c.isMesh && c.material===s.vxm) && !c.isCamera) c.visible = false; }); const a = pic('all'); vis.forEach(([c, v]) => { c.visible = v; });
      const W = s.R.domElement.width, H = a.length/4/W, b = i => sum(a.subarray(((i*H/5) | 0)*W*4, (((i + 1)*H/5) | 0)*W*4)); out[k] = [b(0), b(1), b(2), b(3), b(4)].map(v => Math.round(v/H)); }
    return out; }), all = v => v.reduce((x, y) => x + y);
  check(col.side[2] > 50 && Object.entries(col).every(([k, v]) => v[4] > v[0]*(k==='above' ? .25 : .55)) && all(col.above) > all(col.side)*.45, `${name}: the light column is strong all the way down, also when it is seen from above`, JSON.stringify(col));
  await p.context().close();
}));
