# 素材和代码来源（侵权审查 12-13，交接员整理）

游戏本身版权归作者，见仓库根目录 LICENSE。下面列出游戏里每一类东西是哪来的。新加外部的东西（库、图片、声音、字体）要先写进这里和 vendor/LICENSES.txt。

## 外部代码

| 文件 | 来源 | 许可 |
| --- | --- | --- |
| vendor/three-r128.min.js | Three.js r128 | MIT，全文在 vendor/LICENSES.txt |
| vendor/peerjs-1.5.4.min.js | PeerJS 1.5.4 | MIT |
| 同上，打包在里面 | webrtc-adapter 9.0.1、sdp 3.2.0、eventemitter3 4.0.7、peerjs-js-binarypack 2.1.0 | BSD 3-Clause、MIT、MIT、MIT，全文在 vendor/LICENSES.txt |

除了这两个文件，js/ 和 index.html 都是这个项目自己写的（作者和 Claude 会话），开发过程全在 git 历史里。没有从别的游戏拷代码。

## 图片

- 游戏里没有外部图片文件。人物、地图、道具都是 Three.js 几何体拼的，图标和界面是 SVG、canvas、CSS 画的。
- 仓库里唯一的图片 share.jpg 是分享卡片，用游戏自己的截图做的（tools/promo/share-now.html）。
- 宣传视频和封面都是 tools/promo 里的脚本录游戏画面做的。

## 声音和音乐

- 没有音频文件。音效和音乐都是 Web Audio 在浏览器里现合成的。
- 语音聊天是玩家自己的麦克风。

## 字体

- 不下载字体，用的是玩家设备上的系统字体。
- 宣传视频的字幕用文泉驿正黑（GPL，带字体例外，只在做视频的机器上用，不进游戏）。

## 照着别人作品做的玩法

- 小游戏里照 neal.fun 等网站做的，卡片上写"灵感来自 …"，点它打开原作。名单在 js/20-minigames.js 的 `MG_SRC`。
- 猫盾工业的设计文档写了参考 Minecraft 的"有一个大目标，其余随便玩"（docs/industry*.md）。
- 模式和道具 12-13 改过名（CLAUDE.md "模式和道具改名"那条），去掉跟别的游戏重名的地方。
- 还要改玩法的几项在 docs/queue-code1.md 第 3 条，等作者定。

## 留底

- 设计稿和改动原因都在 docs/ 和提交说明里，git 历史不改写（CLAUDE.md 不许强推 main）。
