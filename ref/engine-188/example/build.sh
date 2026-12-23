#!/bin/bash
# build.sh : the example as one page that works without a connection
cd "$(dirname "$0")"; node parts.mjs >/dev/null || exit 1; node_modules/.bin/esbuild src/main.js --bundle --format=iife --minify --charset=utf8 --legal-comments=none --log-level=warning --outfile=gen/main.bundle.js || exit 1
python3 - <<'P'
js=open('gen/main.bundle.js',encoding='utf-8').read().replace('</script','<\\/script'); h=open('src/main.html',encoding='utf-8').read(); open('example.html','w',encoding='utf-8').write(h.replace('/*JS*/',js,1)); print('example.html', round(len(js)/1e6,2),'MB')
P
