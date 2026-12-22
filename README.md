# 拳王争霸赛 · 开场动画系统

> **Boxing Arena** — 现场派对拳击对决游戏：手机选手拍照，大荧幕上 9 秒搞笑拳击开场（人脸换成真人），定格 VS，再宣布胜者。
> A live party-game boxing intro: contestants' faces on cartoon boxers, a 9-second big-screen opening, VS freeze-frame, then a WINNER reveal.

https://github.com/user-attachments/assets/ed532505-c5cc-4558-acc2-a8faac8faa2d

▶ **Trailer（10 秒，有声音）/ 预告片**，由 Gemini 制作 · 高清原文件 / full quality: [boxing-arena-trailer.mp4](boxing-arena-trailer.mp4)

**How it plays / 实际玩法演示：**

![Boxing Arena 玩法演示 / How it plays](boxing-arena-demo.gif)

1. 手机（主持人页）选比赛、上传选手照片 / Pick the match and add fighter photos on the host phone
2. 选左边红方、右边蓝方，点「开始对决」/ Choose left (red) and right (blue), tap Start
3. 大荧幕播放 9 秒开场并定格在 VS / The big screen plays the 9-second intro and freezes on VS
4. 点赢的那一位，大荧幕宣布 WINNER / Tap the winner — the screen announces WINNER

> 演示里的选手脸是程序自带的卡通占位头像；真人照片会自动抠出头像。The faces in the demo are built-in cartoon placeholders; real photos are cut out automatically.

两个网页：
- **/stage**：电脑接 HDMI 大荧幕，全屏播放 9 秒开场动画，停在 VS 画面。
- **/host**：主持人的手机。选比赛、拍照/上传选手照片、选左右、按开始。

照片只存在服务器内存里（不写磁盘）；服务重启、休眠或点「清除所有照片」就没有了。

## 部署到 Render（新建一个独立服务，不会碰你的 tap rush）

1. 在 GitHub 新建一个**新的** private 仓库（例如 `boxing-arena`），把本文件夹里的所有文件上传进去（网页上 Add file → Upload files 即可）。
2. Render → **New +** → **Web Service** → 选这个新仓库。
   - Name：`boxing-arena`（随意，不要和 tap rush 同名）
   - Runtime：Node　Build Command：留空或 `npm install`　Start Command：`npm start`
   - Instance Type：Free
3. 在 **Environment** 里加一个变量：`EVENT_PIN` = 你自己定的口令（例如 `5201`）。主持人页和舞台页都要输入它。
4. 部署完成后得到地址，例如 `https://boxing-arena.onrender.com`。

> Free 服务闲置 15 分钟会休眠，再次打开要等约 1 分钟启动。活动前 15 分钟请先打开 /stage 和 /host，之后两个页面会自动保持连接。

## 现场流程

1. 电脑连主持人（或另一台手机）的热点 → 浏览器打开 `https://你的地址/stage?pin=口令` → 点 **进入舞台**（会全屏并开启声音）。第一次需要下载约 50MB 的抠图模型，进入页面时就会开始，请提前打开。
2. 把电脑的声音输出切到 HDMI。
3. 主持人手机打开 `https://你的地址/host` → 输入口令。
4. 在 ② 里给 4 位选手拍照/选照片（每人只传一次）。卡片显示「就绪 ✓」就可以用了。
5. ① 选比赛（半决赛 1/2、铜牌赛、金牌赛），③ 选左右（半决赛已自动配好 1v2、3v4；铜牌/金牌赛自己点），按 **▶ 开始对决**。
6. 动画播完停在 VS 画面。**↻ 重播**、**⏹ 回待机**、**🔊 测试音效** 在下方。
7. 活动结束：点 **🗑 清除所有照片**。

电脑键盘备用：`F` 全屏　`空格` 重播　`D` 无需照片的演示　`Esc` 回待机　`T` 测试音效。

## 说明
- 音效全部用程序合成（离线也能响）。想换成现成的音效：放一段 9 秒的 `public/sfx/soundtrack.mp3`。
- 抠图在舞台电脑的浏览器里完成，用的是 imgly background-removal（开源），模型从其官方 CDN 下载。若下载失败，会自动改用「椭圆裁切」，仍可使用。
- 本地试跑：`EVENT_PIN=1234 node server.js`，然后打开 http://localhost:3000/stage?pin=1234 。
- 字体 Anton 使用 SIL OFL 授权（见 public/fonts/Anton-OFL.txt）。

## 4 人 / 8 人模式
主持人页顶部「参赛人数」可切换 4 人或 8 人。8 人模式多出 4 张照片卡（选手 5–8）和「八强赛 1–4（QUARTER-FINAL）」；半决赛、铜牌赛、金牌赛的左右选手由主持人手动选择。

## 两个设计版本
舞台页默认使用 Gemini 版场地/人物（`public/arena_gemini.js`）；在地址后加 `&v=claude` 可切回 Claude 版（`public/arena.js`）。

## 宣布胜者
VS 定格后，主持人在手机页「🏆 宣布胜者」点其中一位：大荧幕出现「WINNER」+ 该选手的大头像、皇冠、彩带和欢呼音效，并保留本场标题。想重来可点「重播」，想回待机点「回待机」。

## 授权 / License
本项目以 **GNU AGPL-3.0**（`AGPL-3.0-only`）授权，见 [LICENSE](LICENSE)。This project is licensed under the GNU Affero General Public License v3.0.

选择 AGPL 是因为内置的抠图库 [@imgly/background-removal](https://github.com/imgly/background-removal-js)（`public/vendor/background-removal.mjs`）本身就是 AGPL-3.0。如果你修改本项目并让他人通过网络使用，需要同样公开你的源码。

第三方组件 / Third-party：
- @imgly/background-removal 1.4.5 — AGPL-3.0（抠图模型由其 CDN 在浏览器端下载）
- onnxruntime-web, lodash, ndarray, zod — MIT（已打包在 `public/vendor/background-removal.mjs` 内）
- Anton 字体 — SIL OFL 1.1（`public/fonts/Anton-OFL.txt`）
- 试玩/演示里的音效由浏览器实时合成；场地、人物与 WINNER 画面为原创绘制代码；trailer 视频由 Gemini 生成。
