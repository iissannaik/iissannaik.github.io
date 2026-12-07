#!/bin/bash
# Hero showcase for iissannaik.github.io: puts four phone screenshots into the phone
# frames of an existing showcase image (1500x783), keeping its background.
# usage: make-showcase.sh <base.png> <out.png> <shot1> <shot2> <shot3> <shot4>
set -e
BASE=$1; OUT=$2; shift 2
FW=312; FR=48; SW=292; SR=38; FH=760
XS=(69 419 769 1119); TS=(197 140 140 197)
rr() { # rounded-rect alpha for W,H with radius $1
  echo "if(gt(abs(X-W/2),W/2-$1)*gt(abs(Y-H/2),H/2-$1),if(lte(hypot(abs(X-W/2)-(W/2-$1),abs(Y-H/2)-(H/2-$1)),$1),255,0),255)"; }
IN="-i $BASE"; FC=""; LAST="[0]"
for i in 0 1 2 3; do
  IN="$IN -i $1"; shift; n=$((i+1)); x=${XS[$i]}; t=${TS[$i]}
  FC="$FC color=c=0x121316:s=${FW}x${FH},format=rgba,geq=r=18:g=19:b=22:a='$(rr $FR)'[f$i];"
  FC="$FC [$n]scale=$SW:-2:flags=lanczos,format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='$(rr $SR)'[s$i];"
  FC="$FC ${LAST}[f$i]overlay=$x:$t[a$i]; [a$i][s$i]overlay=$((x+10)):$((t+10))[b$i];"
  LAST="[b$i]"
done
ffmpeg -v error -y $IN -filter_complex "${FC% }${LAST}format=rgba" -frames:v 1 "$OUT"
