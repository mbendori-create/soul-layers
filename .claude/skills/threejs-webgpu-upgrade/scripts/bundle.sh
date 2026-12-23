#!/bin/bash
# bundle.sh <entry.js> <page.html> <out.html> : one page that works without a connection, three.js included. The page holds the line <script>/*JS*/</script>.
# Run it in the folder of the project (three and esbuild installed there: npm i three@0.188 esbuild).
set -e; [ $# = 3 ] || { sed -n 2,3p "$0" | cut -c3-; exit 3; }; T="$(mktemp -d)"; trap 'rm -r "$T"' EXIT
node_modules/.bin/esbuild "$1" --bundle --format=iife --minify --charset=utf8 --legal-comments=none --log-level=warning --outfile="$T/b.js"
python3 - "$T/b.js" "$2" "$3" <<'P'
import sys
js = open(sys.argv[1], encoding='utf-8').read().replace('</script', '<\\/script'); h = open(sys.argv[2], encoding='utf-8').read()
if h.count('/*JS*/') != 1: sys.exit('the page has to hold /*JS*/ exactly once')
open(sys.argv[3], 'w', encoding='utf-8').write(h.replace('/*JS*/', js, 1)); print(sys.argv[3], round(len(js)/1e6, 2), 'MB')
P
