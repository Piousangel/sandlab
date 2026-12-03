#!/bin/sh
# 캡처 대리 명령(#222): play.sh <포트> <명령> [키=값 ...]
#   open id=2-5 | place x=.. y=.. | drag x1=.. y1=.. x2=.. y2=.. | button name=Run | go n=4 | tap x=.. y=.. | note kind=.. text=".." | record
P=$1; C=$2; shift 2
for kv in "$@"; do set -- "$@" --data-urlencode "$kv"; shift; done
curl -s -G --max-time 180 "http://127.0.0.1:$P/$C" "$@"; echo
