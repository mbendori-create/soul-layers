#!/bin/bash
# make.sh <empty folder> : build the example again from the model of this repository, in a folder of its own. Nothing in the repository changes. About half a minute.
set -e; H="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$H/../../.." && pwd)"; W="$(mkdir -p "$1" && cd "$1" && pwd)"; [ -z "$(ls -A "$W")" ] || { echo "the folder is not empty"; exit 1; }
cp -r "$H"/. "$W"/; cd "$W"; mkdir -p gen ref pic exp lv; export APP="$ROOT/src/app.html"; npm i --silent --no-audit --no-fund three@0.188.0 esbuild@0.28.2 >/dev/null
[ -f "$ROOT/soul_architecture_360_pro.html" ] || (cd "$ROOT" && python3 src/build.py vendor >/dev/null); PAGE="$ROOT/soul_architecture_360_pro.html"
node dump.cjs "$PAGE" >/dev/null; python3 seed.py "$PAGE" seed.html; P=(); for k in 0 1 2 3; do node ref.cjs "$W/seed.html" ref $k/4 & P+=($!); done; for p in "${P[@]}"; do wait "$p"; done; node geo.mjs; python3 data.py; ./build.sh; ./page.sh check check.html; echo "ready: $W/example.html"
