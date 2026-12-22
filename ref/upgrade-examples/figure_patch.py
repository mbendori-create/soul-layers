def rep(a,b):
    global t; assert t.count(a)==1,(a[:80],t.count(a)); t=t.replace(a,b)
rep('fg,qd,pxa,vx,glow,ctn,xr; uniform vec4 dk,ct[3];','fg,qd,pxa,vx,glow,ctn,xr,ftm,chk; uniform vec3 hilC,selC; uniform vec4 dk,ct[3],ck[7];')
rep(' float hb=length(q-vec3(.335,.765,.035))-.115; if(hb>.03) return hb;',' float hb=length(q-vec3(.335,.765,.035))-.115; if(hb>.03) return hb;      // a sphere around the hand: far from it, the hand itself is not worked out')
rep(' return smin(d,f,.007); }',' return mix(smin(d,f,.007),hb,smoothstep(-.01,.03,hb)); }')
rep('float fr; hc=shade(p,rd,fr);','float fr; gz=t; hc=shade(p,rd,fr);')
rep('ctn:{value:0}, xr:{value:0},','ctn:{value:0}, xr:{value:0}, ftm:UN.ft, chk:{value:1}, hilC:{value:new T.Vector3()}, selC:{value:new T.Vector3()}, ck:{value:CHAKRAS.map(c => { const k = deep(c[1], 1.25); return new T.Vector4(k.r, k.g, k.b, c[2]); })},')
rep("  vu.vx.value = Math.min(1, vh);\n","""  vu.vx.value = Math.min(1, vh); vu.chk.value = Math.min(1, vh);
  { const hl = shells.filter(h => h.t.id==='hila').reduce((m, h) => Math.max(m, h.mesh.visible ? h.hv : 0), 0), g = Math.min(1.2, hl)*near; vu.hilC.value.set(1*g, .68*g, .2*g);      // the light of the golden field, and of the chosen layer, on the figure
    const st = S.sel && TIERS.find(t => t.id===S.sel.t), kc = st && !S.sel.d ? deep(st.col, 1.3) : null; SELC.lerp(kc ? V3(kc.r, kc.g, kc.b) : V3(0, 0, 0), kF); vu.selC.value.copy(SELC); }
""")
rep("const vol = new T.Mesh(new T.BoxGeometry(B.x*2, B.y*2, B.z*2), vm);","const SELC = new T.Vector3();\nconst vol = new T.Mesh(new T.BoxGeometry(B.x*2, B.y*2, B.z*2), vm);")
