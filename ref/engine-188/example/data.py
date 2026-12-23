# data.py : pack the starting points of today's flows (ref/attr.json) and the values of today's body view (ref/body.json, ref/bright.json) into gen/data.js
import json,struct,base64
a=json.load(open('ref/attr.json')); pick={'fountain':['position','k'],'merPts':['position','q'],'spiral':['position'],'spokes':['position','color']}
o={k:{q:base64.b64encode(struct.pack('<%df'%len(a[k][q]),*a[k][q])).decode() for q in v} for k,v in pick.items()}
b=json.load(open('ref/body.json')); g=json.load(open('ref/bright.json'))
def rn(v): return [rn(x) for x in v] if isinstance(v,list) else (round(v,6) if isinstance(v,float) else v)
st={k:{q:({u:rn(w) for u,w in x.items()} if q=='u' else rn(x)) for q,x in v.items()} for k,v in b['state'].items()}
bright={'vol':g['state']['vol']['u']['cl'],**{k:g['state'][k]['u']['col'] for k in('hila0','hila1','hila2','hilaEnv')}}
open('gen/data.js','w').write('export const A='+json.dumps(o,separators=(',',':'))+';\nexport const ST='+json.dumps({'state':st,'off':[]},separators=(',',':'))+';\nexport const BRIGHT='+json.dumps(rn(bright),separators=(',',':'))+';\nconst f=s=>{ const b=atob(s),n=new Uint8Array(b.length); for(let i=0;i<b.length;i++) n[i]=b.charCodeAt(i); return Array.from(new Float32Array(n.buffer)); };\nexport const unpack=()=>Object.fromEntries(Object.entries(A).map(([k,v])=>[k,Object.fromEntries(Object.entries(v).map(([q,s])=>[q,f(s)]))]));\n')
