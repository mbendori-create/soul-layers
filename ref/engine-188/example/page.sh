#!/bin/bash
# page.sh <entry> <out.html> : one entry of the example as a page that holds everything in it
cd "$(dirname "$0")"; node_modules/.bin/esbuild src/$1.js --bundle --format=iife --minify --log-level=warning --outfile=gen/$1.bundle.js || exit 1
python3 - "$1" "$2" <<'P'
import sys; js=open(f'gen/{sys.argv[1]}.bundle.js',encoding='utf-8').read().replace('</script','<\\/script'); open(sys.argv[2],'w',encoding='utf-8').write('<!doctype html><meta charset=utf-8><style>body{margin:0;background:#050820}canvas{display:block}</style><canvas></canvas><script>'+js+'</script>')
P
