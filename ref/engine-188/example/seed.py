# seed.py <page of the model> <out.html> : the same page with a clock that moves only when it is told to (__step) and with the same "chance" every time, so that two pictures can be compared
import sys
RND = '<script>(()=>{ let a=12345; window.__rnd=()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; let now=1000, q=[]; window.requestAnimationFrame=f=>{ q.push(f); return q.length; }; performance.now=()=>now; window.__step=(ms=1000/60)=>{ now+=ms; const l=q; q=[]; for(const f of l) f(now); }; })();</script>'
t = open(sys.argv[1], encoding='utf-8').read(); i = t.index('const stage = $('); t = t[:i] + t[i:].replace('Math.random()', '__rnd()'); j = t.index('<head>') + 6
open(sys.argv[2], 'w', encoding='utf-8').write(t[:j] + RND + t[j:])
