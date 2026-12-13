# 宣传视频（交接员每两天录一次）

```
node tools/promo/record.js   # 本机起服务、无头浏览器录素材：第一屏、猫盾寻宝、猫盾追逃、猫盾竞技、猫盾工业，一帧一张图，输出 raw/<段名>/ 和 segs.json；画质开超高、1920x1080，大概要 15 分钟
tools/promo/cut.sh           # 按 segs.json 拼成 out.mp4：每段一行字，片尾 3 秒网址
```

录出来的 raw/、seg*.mp4、out.mp4 不进仓库。字幕改 cut.sh 里的 cap，新模式在 record.js 里照着加一段。
