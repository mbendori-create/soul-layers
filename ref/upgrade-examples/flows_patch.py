# denser flows, all worked out on the graphics card: same paths, same directions, many more and finer points, in comets
rep("const SPN = 360, spA","const SPN = 9600, spA")
rep("spA[i*3+2] = .55+.45*Math.random(); }","spA[i*3+2] = .15+.85*Math.random()**2; }")
rep("float r=(.016+.0036*abs(y))*1.7; float a=position.y+y*9.+time*1.6;","float g=fract(sin(position.x*917.3)*43758.5), g2=fract(sin(position.x*311.7)*24634.6); float r=(.016+.0036*abs(y))*(1.7+(g-.5)*1.5*g2); float a=position.y+y*9.+time*1.6+(g2-.5)*.9;")
rep("psize(.021*ps/-mv.z,pr,26.,dim,vb); gl_Position=projectionMatrix*mv;\n    va=position.z","psize((.0030+.0085*position.z*position.z)*ps/-mv.z,pr,26.,dim,vb); gl_Position=projectionMatrix*mv;\n    va=.85*mix(.38,1.,smoothstep(.9,2.3,-mv.z))*position.z")
rep("const FN = 900, fa = new Float32Array(FN*3);\nfor(let i=0;i<FN;i++){ fa[i*3]=Math.random()*Math.PI*2; fa[i*3+1]=Math.random(); fa[i*3+2]=.05+Math.random()*.05; }",
"const FL = 34, FN = 1100*FL, fa = new Float32Array(FN*3), fk = new Float32Array(FN);\nfor(let c=0;c<FN/FL;c++){ const a=Math.random()*Math.PI*2, u=Math.random(), v=.05+Math.random()*.05; for(let k=0;k<FL;k++){ const i=c*FL+k; fa[i*3]=a; fa[i*3+1]=u; fa[i*3+2]=v; fk[i]=k/FL; } }")
rep("fg.setAttribute('position', new T.Float32BufferAttribute(fa,3));","fg.setAttribute('position', new T.Float32BufferAttribute(fa,3)); fg.setAttribute('k', new T.Float32BufferAttribute(fk,1));")
rep("vertexShader:`uniform float time,a,b,cutc,pr,ps; varying float va; varying float vb; ${PSIZE}${SIMPLEX}\n void main(){ float ph=position.x, u=fract(position.y+time*position.z), fc=1.; vec3 p;",
"vertexShader:`attribute float k; uniform float time,a,b,cutc,pr,ps; varying float va; varying float vb; ${PSIZE}${SIMPLEX}\n void main(){ float ph=position.x, u=fract(position.y+time*position.z-k*.052), fc=1.; vec3 p;")
rep("gl_PointSize=psize(.031*ps/-mv.z,pr,40.,dim,vb);\n  va*=dim","gl_PointSize=psize(mix(.0150,.0050,sqrt(k))*ps/-mv.z,pr,18.,dim,vb); va*=.95*pow(1.-k,1.3);\n  va*=dim")
rep("const meridians = segs(polyGeo(merLines), merMat, 22); scene.add(meridians);","""const meridians = segs(polyGeo(merLines), merMat, 22); scene.add(meridians);
{ const P = [], Q = []; merLines.forEach((L, j) => { const c = new T.CatmullRomCurve3(L.map(v => new T.Vector3(...v))), n = 420; c.getSpacedPoints(n).forEach((v, i) => { P.push(v.x, v.y, v.z); Q.push(i/n*c.getLength(), j*.37 + (j%2)*.21, Math.random()); }); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P,3)); g.setAttribute('q', new T.Float32BufferAttribute(Q,3));
  const m = new T.ShaderMaterial({uniforms:{time:UN.ft, vis:VIS.mer, pr:UN.pr, ps:UN.ps}, vertexShader:`attribute vec3 q; uniform float time,pr,ps; varying float va; varying float vb; ${PSIZE}
   void main(){ float f=fract(time*.42-q.x*2.6+q.y), h=exp(-pow((f-.5)*5.,2.)); vec3 p=position+normalize(vec3(position.x*.4,0.,position.z)+1e-4)*.006*(q.z-.3); vec4 mv=modelViewMatrix*vec4(p,1.); float dim; gl_PointSize=psize((.0032+.0036*h*q.z)*ps/-mv.z,pr,14.,dim,vb); va=(.06+.85*h*(.3+.7*q.z))*dim; gl_Position=projectionMatrix*mv; }`,
   fragmentShader:`uniform float vis; varying float va; varying float vb; ${TONE}${BOKEH} void main(){ gl_FragColor=light(mix(vec3(.35,.85,1.),vec3(.85,1.,1.),va*.4)*bokeh(vb)*va*vis,82.); }`, depthTest:false, ...SCREEN});
  const pt = new T.Points(g, m); pt.renderOrder = 22; pt.frustumCulled = false; meridians.add(pt); }""")
