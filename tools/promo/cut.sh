#!/bin/bash
# 把 raw/<段名>/ 里一帧一张的图按 segs.json 拼成成片 out.mp4：每段配一行字，最后 3 秒片尾
set -e
cd "$(dirname "$0")"
# 竖屏：tools/promo/cut.sh vertical
[ -n "$1" ] && cd "$1"
WH=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=s=x:p=0 raw/intro/00001.jpg); W=${WH%x*}; H=${WH#*x}
# 字号和字幕条按画面高度算：横屏 1080 高时字 60、条 138
S=$(( W < H ? W : H )); FS=$(( S * 40 / 720 )); BAR=$(( S * 92 / 720 )); TY=$(( S * 70 / 720 ))
FONT=/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc
python3 - <<'PY' > parts.txt
import json
J=json.load(open('segs.json')); S={s['name']:s for s in J['segs']}
cap={'intro':'猫盾の游戏 · 打开网页就能玩','hunt':'猫盾寻宝 · 迷宫里开箱子，撤出去才算赢','night':'猫盾追逃 · 1 个追捕者对 4 个逃生者','blaze':'猫盾竞技 · 2v2 选牌对打，还有 16 人乱斗','industry':'猫盾工业 · 从石头一路造到火箭','auction':'拍卖行 · 盲拍一整箱，开箱才知道赚没赚'}
# 每段用哪几帧：从第几帧起、最多几帧。合起来 37 秒，加片尾 3 秒正好 40 秒
cut={'intro':(1,120),'hunt':(1,195),'night':(1,195),'blaze':(1,195),'industry':(1,195),'auction':(21,210)}
for k in ['intro','hunt','night','blaze','industry','auction']:
    if k in S and S[k]['frames']: print('%s|%s|%d|%d'%(k,cap[k],cut[k][0],min(cut[k][1],S[k]['frames']-cut[k][0]+1)))
PY
i=0; : > list.txt
while IFS='|' read -r k c st n; do
  ffmpeg -nostdin -loglevel error -y -framerate 30 -start_number "$st" -i "raw/$k/%05d.jpg" -f lavfi -i anullsrc=r=44100:cl=stereo -frames:v "$n" \
    -vf "drawbox=x=0:y=ih-$BAR:w=iw:h=$BAR:color=black@0.55:t=fill,drawtext=fontfile=$FONT:text='$c':fontcolor=white:fontsize=$FS:x=(w-text_w)/2:y=h-$TY" \
    -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -c:a aac -shortest seg$i.mp4
  echo "file 'seg$i.mp4'" >> list.txt; i=$((i+1))
done < parts.txt
ffmpeg -loglevel error -y -f lavfi -i color=c=0x7ec8e3:s=${W}x${H}:d=3:r=30 -f lavfi -t 3 -i anullsrc=r=44100:cl=stereo \
  -vf "drawtext=fontfile=$FONT:text='nickyu28.github.io/maodun':fontcolor=white:fontsize=$(( FS * 7 / 5 )):x=(w-text_w)/2:y=h/2-$(( FS * 2 )),drawtext=fontfile=$FONT:text='不用下载 · 能跟朋友联机':fontcolor=white:fontsize=$FS:x=(w-text_w)/2:y=h/2+$(( FS / 2 ))" \
  -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -c:a aac -shortest seg$i.mp4
echo "file 'seg$i.mp4'" >> list.txt
ffmpeg -loglevel error -y -f concat -safe 0 -i list.txt -c copy out.mp4
ffprobe -v error -show_entries format=duration,size -of default=nw=1 out.mp4
