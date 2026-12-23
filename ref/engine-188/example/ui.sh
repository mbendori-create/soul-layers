#!/bin/bash
# ui.sh <gl|gpu> <pc|phone> : every button, in three parts at the same time
cd "$(dirname "$0")"; cp example.html exp/u_$1_$2.html; for k in a b c; do MEAS=1 T=${T:-100} node ui.cjs $1 $2 exp/u_$1_$2.html $k > lv/ui_$1_$2_$k.txt 2>&1 & done; wait; grep -h "BAD\|TIMEOUT\|FAIL\|bad$\|speed" lv/ui_$1_$2_?.txt
