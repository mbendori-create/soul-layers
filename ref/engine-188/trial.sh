#!/bin/bash
# Builds the model on three.js 188 in a separate folder and compares it with the present one, in 17 states. Changes nothing in the project.
# usage: ref/engine-188/trial.sh <empty work folder>      result: <folder>/tree/soul_architecture_360_pro.html, <folder>/im/*.png
set -e; H=$(cd "$(dirname "$0")" && pwd); P=$(cd "$H/../.." && pwd); mkdir -p "$1/im"; W=$(cd "$1" && pwd); cd "$W"
npm init -y >/dev/null; npm i three@0.188.0 esbuild --silent
cp "$H/entry.js" .; npx esbuild entry.js --bundle --minify --format=iife --legal-comments=inline --charset=utf8 --outfile=three188.js --log-level=warning
mkdir -p tree; cp -r "$P/src" "$P/app" "$P/vendor" tree/; cp three188.js tree/vendor/three/package/build/three.min.js
python3 - "$P" "$W" <<'PY'
import sys, subprocess
P, W = sys.argv[1:3]
f = W + '/tree/src/app.html'; t = open(f, encoding='utf-8').read()
a = "  if(!R.getContext()) throw new Error('no context');\n"; assert t.count(a) == 1
open(f, 'w', encoding='utf-8').write(t.replace(a, a + "  R.outputColorSpace = T.LinearSRGBColorSpace;             // the shaders already give the colours of the screen\n"))
subprocess.run(['python3', 'src/build.py', 'vendor'], cwd=W + '/tree', check=True)
# the same clock and the same chance in both, so that every difference in the pictures comes from the engine
RND = '<script>(()=>{ let a=12345; window.__rnd=()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; let now=1000, q=[]; window.requestAnimationFrame=f=>{ q.push(f); return q.length; }; performance.now=()=>now; window.__step=(ms=1000/60)=>{ now+=ms; const l=q; q=[]; for(const f of l) f(now); }; })();</script>'
for n, p in (('old', P), ('new', W + '/tree')):
    t = open(p + '/soul_architecture_360_pro.html', encoding='utf-8').read(); i = t.index('const stage = $(')
    t = t[:i] + t[i:].replace('Math.random()', '__rnd()'); j = t.index('<head>') + 6
    open(W + '/' + n + '_seed.html', 'w', encoding='utf-8').write(t[:j] + RND + t[j:])
PY
for a in old new; do for k in 0 1; do node "$H/states.js" "$W/${a}_seed.html" "$W/im/$a" $k/2 & done; done; wait
python3 "$H/compare.py" "$W/im" old new
