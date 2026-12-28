// Checks the figure, the dense flows, and the two buttons "without flow" and "golden crown", on a computer and on a phone:
// - the skin by which things are laid on the body is the skin that is drawn, and the channels of the meridians lie on it;
// - the vortex stays what it is: 12 tubes of light with light running in a spiral, not a cloud of points;
// - the flows: how many points, fewer on a phone and when the quality is lowered; the light of the golden egg goes down the outside and up the axis;
// - "without flow": the points and the waves go out, the walls and their grid lines stay, and the torus field moves exactly as it does with the flow;
// - the button "flow of light" shows that it is off then, and brings the flow back; all is kept when the page is saved;
// - "golden crown": both crowns, the fibres, the labels and the list turn to gold, and back to exactly the same blue.
// usage: node tests/ui/figure_flows.js [file.html]
// Prints PASS/FAIL lines. Exit code 1 if anything failed.
const { check, open, run } = require('../sim.js');
run([['desktop', 640, 640, {}], ['phone', 390, 700, {touch:true}]].map(([name, w, h, o]) => async b => {
  const p = await open(b, w, h, {draw:true, ...o}), ok = (c, m, d) => check(c, name + ': ' + m, d);
  await p.evaluate(() => { const s = window.__soul; window.__draw = s.R.render; s.R.render = () => {}; Object.defineProperty(s.SM, 'drift', {get:() => 0, set(){}}); s.S.auto = false; s.sync(); __sim.run(40, 50); });
  // ---- the figure
  const skin = await p.evaluate(() => { const s = window.__soul, T3 = s.cam.constructor, g = document.createElement('canvas').getContext('webgl2'); g.getExtension('EXT_color_buffer_float');
    const src = s.vm.fragmentShader, a = src.indexOf('float sdCap('), z = src.indexOf('float sdfW('), N = 64;
    const sh = (t, c) => { const o = g.createShader(t); g.shaderSource(o, c); g.compileShader(o); if(!g.getShaderParameter(o, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(o)); return o; }, P = g.createProgram();
    g.attachShader(P, sh(g.VERTEX_SHADER, 'attribute vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }')); g.attachShader(P, sh(g.FRAGMENT_SHADER, 'precision highp float; uniform float brf,ctn; uniform vec4 ct[3]; uniform sampler2D Q;\n' + src.slice(a, z) + '\nvoid main(){ vec3 p=texelFetchLike(gl_FragCoord.xy); gl_FragColor=vec4(bodyD(p),0.,0.,1.); }'.replace('texelFetchLike(gl_FragCoord.xy)', 'texture2D(Q,gl_FragCoord.xy/' + N + '.).xyz')));
    g.linkProgram(P); g.useProgram(P);
    const rest = [], pts = []; let sd = 7; const rnd = () => (sd = (sd*16807) % 2147483647)/2147483647;
    while(pts.length < N*N){ const q = s.onSkin((rnd()*2-1)*.42, rnd()*1.74 - .87, (rnd()*2-1)*.14).p; pts.push([q.x, q.y + .88, q.z]); }
    const tex = (d, i) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, N, N, 0, g.RGBA, g.FLOAT, d); for(const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.NEAREST); return t; };
    const out = tex(null), fb = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, out, 0); tex(new Float32Array(pts.flatMap(q => [...q, 1])));
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), g.STATIC_DRAW); const l = g.getAttribLocation(P, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0); g.viewport(0, 0, N, N); g.drawArrays(g.TRIANGLES, 0, 3);
    const r = new Float32Array(N*N*4); g.readPixels(0, 0, N, N, g.RGBA, g.FLOAT, r);
    const e = pts.map((q, i) => [Math.abs(r[i*4]), q]).filter(([, q]) => !(Math.abs(q[0]) > .25 && q[1] < .85)).map(v => v[0]).sort((x, y) => x - y);      // the hand is a mitten there
    const mp = s.meridians.geometry.attributes.position, me = []; for(let i = 0; i < mp.count; i += 7){ const x = mp.getX(i), y = mp.getY(i) + .88, z = mp.getZ(i); if(Math.abs(x) > .24 && y < .9) continue; me.push(s.skinJ(x, y, z)); }
    return {n:e.length, mid:e[e.length >> 1]*1000, p95:e[Math.floor(e.length*.95)]*1000, mer:[Math.min(...me)*1000, Math.max(...me)*1000]}; });
  ok(skin.mid < 1 && skin.p95 < 7, 'the skin on which things are laid is the skin that is drawn', `middle ${skin.mid.toFixed(2)} mm, 95% under ${skin.p95.toFixed(1)} mm, in ${skin.n} places`);
  ok(skin.mer[0] > -2 && skin.mer[1] < 9, 'the channels of the meridians lie on the skin', skin.mer.map(v => v.toFixed(1)).join(' to ') + ' mm');
  // ---- the flows
  const pts = await p.evaluate(() => { const s = window.__soul, n = () => [s.fountain, s.merPts].map(o => o.geometry.instanceCount), a = n(); s.lean = true; const low = n(); s.lean = false; return {all:[s.fountain, s.merPts].map(o => o.geometry.attributes.position.count), a, low, back:n()}; });
  ok(pts.all.join()==='37400,5052' && pts.a.every((v, i) => name==='phone' ? v < pts.all[i]*.65 && v > pts.all[i]*.55 : v===pts.all[i]) && pts.a[0] % 34 === 0, 'the flows have their points', JSON.stringify(pts.a));
  ok(await p.evaluate(() => [__soul.fountain, __soul.merPts].every(o => !o.isPoints && !/gl_Point/.test(o.material.vertexShader + o.material.fragmentShader))), 'the dense flows are squares, not gl.POINTS: with those an NVIDIA card on Windows lost the drawing');
  ok(pts.low.every((v, i) => v <= pts.a[i]*.51), 'fewer points while the quality is lowered', JSON.stringify(pts.low)); ok(pts.back.join()===pts.a.join(), 'and all of them again afterwards');
  const dir = await p.evaluate(() => { const v = window.__soul.fm.vertexShader; return {t:/u=fract\(position\.y\+time\*position\.z-k\*/.test(v), out:/axis=u>=\.78,[^]*if\(!axis\)\{ float th=u\/\.78\*3\.14159; float y=cos\(th\)/.test(v), up:/mix\(-b,b,v\)/.test(v)}; });
  ok(dir.t && dir.out && dir.up, 'the light of the golden egg goes down the outside and up the axis, as before');
  const cover = await p.evaluate(() => { const s = window.__soul, parts = g => { const I = g.index.array, n = g.attributes.position.count, r = [...Array(n).keys()], f = i => { while(r[i]!==i) i = r[i] = r[r[i]]; return i; }; for(let i = 0; i < I.length; i += 3){ r[f(I[i])] = f(I[i+1]); r[f(I[i+1])] = f(I[i+2]); } const c = {}; for(const i of I){ const k = f(i); c[k] = (c[k] || 0) + 1; } return Object.values(c).filter(v => v > 60).length; };
    s.ensureDmg('dirt'); const g = s.bodyGeo(-.003, .016), P = g.attributes.position.array; let lo = 9, out = -9; for(let i = 0; i < P.length; i += 3){ lo = Math.min(lo, P[i+1] + .88); out = Math.max(out, s.skinJ(P[i], P[i+1] + .88, P[i+2])); } return {parts:parts(g), small:parts(s.bodyGeo(0, .036)), lo, out:out*1000}; });
  ok(cover.parts===1 && cover.small===1 && cover.lo < .03 && cover.out < 1, 'the figure that hides what is behind it is whole, down to the feet, and under the skin', JSON.stringify(cover));
  const vx = await p.evaluate(() => { const s = window.__soul; let tubes = null; s.scene.traverse(o => { if(o.isLineSegments && o.geometry.attributes.tk) tubes = o; }); const a = tubes.geometry.attributes, k = new Set(a.tk.array), P = a.position.array, an = new Set(); for(let i = 0; i < P.length; i += 3) an.add((Math.round(Math.atan2(P[i+2], P[i])*6/Math.PI) + 12) % 12);
    return {tubes:k.size, angles:an.size, seen:tubes.visible, spiral:s.spiral.geometry.attributes.position.count, turn:/a=position\.y\+y\*9\.\+time\*1\.6/.test(s.spM.vertexShader), axis:/gone=axis&&\(k>\.001\|\|[^]*if\(gone\|\|/.test(s.fm.vertexShader)}; });
  ok(vx.tubes===12 && vx.angles===12 && vx.seen && vx.spiral===360 && vx.turn && vx.axis, 'the vortex is 12 tubes of light, with 360 lights running in a spiral and no comets over it', JSON.stringify(vx));
  // ---- without flow
  const T = await p.evaluate(() => { const s = window.__soul, S = s.S, $ = id => document.getElementById(id), w = __sim;
    const snap = () => s.torObjs.map(o => [o.l, o.p].map(m => { const u = m.uniforms; return [u.ph.value, u.pulse.value, u.hi.value, u.dir.value.x, u.dir.value.y].map(v => v.toFixed(4)).join(); }).join('|') + o.a.toFixed(5) + o.g.visible).join(';');
    const go = off => { S.noflow = off; s.sync(); s.setT(20); s.setTorus(true, 'both'); w.run(100, 50); s.setT(20); s.TOR.on = s.TOR.pulse = s.TOR.dn = 1; const L = []; for(let k = 0; k < 24; k++){ w.step(400); w.step(1); L.push(snap()); } return L; };
    const a = go(false), b = go(true), pulse = s.TOR.pulse; w.run(60, 50); const st = {fl:s.UN.fl.value, fountain:s.fountain.visible, spiral:s.spiral.visible, mer:s.merPts.visible, lines:s.meridians.visible, flames:s.crownTop.children.concat(s.crownTop.parent.children).filter(o => o.isPoints && o.material.uniforms.c1).every(o => o.material.uniforms.fl===s.UN.fl && o.material.uniforms.time===s.UN.lt), vx:s.vxm.uniforms.flow.value, shells:s.shells.some(h => h.mesh.visible)};
    const l0 = s.UN.lt.value, f0 = s.UN.ft.value; w.run(20, 50); const l1 = s.UN.lt.value, f1 = s.UN.ft.value;
    const pr = () => [$('tNoFlow'), document.querySelector('[data-tg=flow]')].map(e => e.getAttribute('aria-pressed')).join(), on = pr(); document.querySelector('[data-tg=flow]').click(); const back = [S.noflow, S.flow, pr()].join(); w.step(16); const l2 = s.UN.lt.value; w.run(60, 50); const st2 = {fl:s.UN.fl.value, fountain:s.fountain.visible, spiral:s.spiral.visible, mer:s.merPts.visible};
    S.flow = false; s.sync(); $('tNoFlow').click(); const from = [S.noflow, S.flow, pr()].join(); $('tNoFlow').click(); const off = [S.noflow, S.flow, pr()].join();
    return {same:a.filter((v, i) => v===b[i]).length, n:a.length, moves:new Set(b).size, pulse, st, l:[l0, l1, l2], f:f1 - f0, on, back, st2, from, off}; });
  ok(T.same===T.n && T.moves > 20 && T.pulse > .99, 'without flow the torus field moves exactly as with it', `${T.same} of ${T.n} moments are the same, ${T.moves} different states`);
  ok(T.st.fl===0 && !T.st.fountain && !T.st.spiral && !T.st.mer && T.st.flames && T.st.vx===0, 'without flow no point of light runs', JSON.stringify(T.st)); ok(T.st.lines && T.st.shells, 'and the lines of the meridians and the walls stay');
  ok(T.l[0]===T.l[1] && T.f > .5, 'the walls stand still, the elements go on', `${T.l[0].toFixed(2)}, ${T.f.toFixed(2)}`); ok(Math.abs(T.l[2] - T.l[1]) < .06, 'the flow goes on from the place where it stopped', (T.l[2] - T.l[1]).toFixed(3));
  ok(T.on==='true,false' && T.back==='false,true,false,true' && T.st2.fl===1 && T.st2.fountain && T.st2.spiral && T.st2.mer, 'the button "flow of light" shows it, and brings the flow back', T.on + ' / ' + T.back);
  ok(T.from==='true,true,true,false' && T.off==='false,true,false,true', 'from "flow of light" off, "without flow" still leaves the torus working', T.from + ' / ' + T.off);
  // ---- the golden crown
  const G = await p.evaluate(() => { const s = window.__soul, w = __sim, $ = id => document.getElementById(id), hex = () => { const L = []; s.crownTop.traverse(o => { const u = o.material && o.material.uniforms; if(u) for(const k of ['col','c1','c2']) if(u[k]) L.push(u[k].value.getHexString()); }); L.push(s.fibMat.uniforms.col.value.getHexString()); return L.join(); };
    const css = () => [$('t-crowns').style.getPropertyValue('--c'), ...[...document.querySelectorAll('.lab')].filter(e => /הכתר ה/.test(e.textContent)).map(e => e.style.getPropertyValue('--c'))].join(), a = hex(), ca = css(); s.S.crowns = false; $('tGold').click(); w.run(80, 50); const b = hex(), cb = css(), on = $('tGold').getAttribute('aria-pressed'), shown = s.S.crowns; $('tGold').click(); w.run(80, 50); return {a, b, back:hex(), ca, cb, cback:css(), on, shown}; });
  ok(G.on==='true' && G.shown && G.b.split(',').every(c => { const n = parseInt(c, 16), r = n >> 16, g = n >> 8 & 255, bl = n & 255; return r >= g && g > bl; }), 'the crowns and their fibres are golden', G.b);
  ok(G.a===G.back && G.a!==G.b && G.ca===G.cback, 'and back to the same blue', G.back); ok(/^(#ffce5c,){2,}#ffce5c$/.test(G.cb), 'the labels and the list show the gold', G.cb);
  // ---- a slow device
  const q = await open(b, w, h, {...o, adapt:true}), A = await q.evaluate(() => { const s = window.__soul, w = __sim, n = () => s.fountain.geometry.instanceCount/s.fountain.geometry.attributes.position.count, out = [n()]; let flips = 0, was = s.lean; const go = (sec, ms) => { for(let k = 0; k < sec*1000/ms; k++){ w.step(ms); if(s.lean!==was){ was = s.lean; flips++; } } out.push(+n().toFixed(2)); };
    go(12, 70); go(25, 8); go(12, 70); go(25, 8); return {out, flips, dpr:s.dpr}; });
  ok(A.out[1] < A.out[0]*.51 && Math.abs(A.out[2] - A.out[0]) < .01 && A.out[3]===A.out[1] && A.out[4]===A.out[1] && A.flips===3, 'a slow device gets fewer points, and they do not come and go', JSON.stringify(A)); await q.context().close();
  // ---- the sentences and the search
  const W = await p.evaluate(() => { const s = window.__soul, $ = id => document.getElementById(id); s.S.flow = false; s.S.noflow = false; s.sync(); __sim.run(40, 50); $('tNoFlow').click(); __sim.step(16); const pop = s.UN.fl.value; $('tNoFlow').click(); __sim.run(40, 50); return {pop}; });
  ok(W.pop===0, 'no flash of light when "without flow" is pressed while the flow is off', String(W.pop));
  // ---- kept
  const K = await p.evaluate(() => { const s = window.__soul; s.S.noflow = s.S.gold = true; const c = JSON.parse(JSON.stringify(s.S)); s.S.noflow = s.S.gold = false; s.restore(c); s.sync(); return [s.S.noflow, s.S.gold]; });
  ok(K[0] && K[1], 'both choices are kept with the page');
  await p.context().close();
}));
