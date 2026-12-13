#!/bin/bash
# 把 raw 里的素材按 segs.json 剪成成片 out.mp4：每段配一行字，最后 3 秒片尾
set -e
cd "$(dirname "$0")"
# 竖屏：tools/promo/cut.sh vertical
[ -n "$1" ] && cd "$1"
F=$(ls raw/*.webm)
WH=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=s=x:p=0 "$F"); W=${WH%x*}; H=${WH#*x}
FS=$(( W < H ? 34 : 40 )); FONT=/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc
python3 - "$F" <<'PY' > parts.txt
import json,sys
S={s['name']:s for s in json.load(open('segs.json'))['segs']}
cap={'intro':'猫盾の游戏 · 打开网页就能玩','hunt':'猫盾寻宝 · 迷宫里开箱子，撤出去才算赢','night':'猫盾追逃 · 1 个追捕者对 4 个逃生者','blaze':'猫盾竞技 · 2v2 选牌对打，还有 16 人乱斗','industry':'猫盾工业 · 从石头一路造到火箭'}
for k in ['intro','hunt','night','blaze','industry']:
    s=S[k]; a=s['a']+(0 if k=='intro' else 0.3); d=min(s['b']-a, 4.5 if k=='intro' else 7.5)
    print('%s|%.2f|%.2f|%s'%(k,a,d,cap[k]))
PY
i=0; : > list.txt
while IFS='|' read -r k a d c; do
  ffmpeg -nostdin -loglevel error -y -ss "$a" -t "$d" -i "$F" -f lavfi -t "$d" -i anullsrc=r=44100:cl=stereo \
    -vf "fps=30,drawbox=x=0:y=ih-92:w=iw:h=92:color=black@0.55:t=fill,drawtext=fontfile=$FONT:text='$c':fontcolor=white:fontsize=$FS:x=(w-text_w)/2:y=h-70" \
    -c:v libx264 -preset veryfast -crf 22 -pix_fmt yuv420p -c:a aac -shortest seg$i.mp4
  echo "file 'seg$i.mp4'" >> list.txt; i=$((i+1))
done < parts.txt
ffmpeg -loglevel error -y -f lavfi -i color=c=0x7ec8e3:s=${W}x${H}:d=3:r=30 -f lavfi -t 3 -i anullsrc=r=44100:cl=stereo \
  -vf "drawtext=fontfile=$FONT:text='nickyu28.github.io/maodun':fontcolor=white:fontsize=$(( W < H ? 44 : 56 )):x=(w-text_w)/2:y=h/2-80,drawtext=fontfile=$FONT:text='不用下载 · 能跟朋友联机':fontcolor=white:fontsize=$FS:x=(w-text_w)/2:y=h/2+20" \
  -c:v libx264 -preset veryfast -crf 22 -pix_fmt yuv420p -c:a aac -shortest seg$i.mp4
echo "file 'seg$i.mp4'" >> list.txt
ffmpeg -loglevel error -y -f concat -safe 0 -i list.txt -c copy out.mp4
ffprobe -v error -show_entries format=duration,size -of default=nw=1 out.mp4
