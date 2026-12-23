# 演示视频工程（HyperFrames）

《小确幸》的 108 秒竖屏演示片源码：`1080 × 1920`、30 fps、9 段分镜、逐字字幕、原创配乐。
画面完全由一份 `index.html` 描述（GSAP 时间线），用 [HyperFrames](https://hyperframes.heygen.com) 逐帧渲染。

## 目录

```
video/
├── index.html        # 时间线 + 版式（唯一需要手写的源文件）
├── bgm-folk.mjs      # 配乐合成脚本（纯 Node，无第三方采样）
├── package.json      # preview / check / render 脚本
├── hyperframes.json  # HyperFrames 工程配置
├── meta.json
└── assets/
    ├── *.png         # 应用截图素材（已随仓库提供）
    ├── kai.ttf       # 楷体，本地自备（见下）
    ├── song.ttf      # 宋体，本地自备（见下）
    └── bgm.wav       # 由 bgm-folk.mjs 生成（见下）
```

## 准备缺失的资源

仓库不包含字体与生成的音频，需要本地补齐：

1. **字体**（Windows 自带字体不允许再分发）：
   - 把一款楷体放到 `assets/kai.ttf`（例如复制 `C:\Windows\Fonts\simkai.ttf`）
   - 把一款宋体/明朝体放到 `assets/song.ttf`
   - 页面里只写了字体族名 `QXKai` / `QXSong`，换字体不用改代码；不放字体会退化成系统默认字体。
2. **配乐**：在 `video/` 下执行

   ```bash
   node bgm-folk.mjs
   ```

   会生成 `assets/bgm.wav`（108 秒、44.1 kHz 立体声 16-bit）。脚本用 Karplus-Strong 拨弦算法合成木吉他：F–C–Dm7–Bb 循环、八分音符分解、每小节带轻微时间抖动；片头只弹半拍留白，主体段加极轻沙锤，转场处有闷响重音。没有任何外部音频素材。

## 检查与渲染

需要 Node.js ≥ 22 与 FFmpeg。

```bash
npx --yes hyperframes lint                     # 静态检查时间线
npx --yes hyperframes check --samples 24       # 逐时间点检查文字溢出/遮挡
npx --yes hyperframes preview                  # 浏览器里实时预览
npx --yes hyperframes render --quality high --output renders/final.mp4
```

如果系统里 FFmpeg / ffprobe 不在 PATH：

```powershell
$env:HYPERFRAMES_FFMPEG_PATH = 'C:\ffmpeg\bin\ffmpeg.exe'
$env:HYPERFRAMES_FFPROBE_PATH = '<你的 ffprobe.exe 路径>'
```

## 分镜

| 时间 | 段落 | 内容 |
| --- | --- | --- |
| 0:00 | 片头 | 作品名、副标题、编号章 |
| 0:10 | 初衷 | 相册网格铺满再暗下去；「照片留住了画面，留不住那天的心情」 |
| 0:27 | 01 拍 | 空相纸 + 指尖点击涟漪 |
| 0:40 | 02 听 | 点播放键 → 推成特写：读数、手写批注、红圈圈住播放键 |
| 0:56 | 03 收 | 组曲列表，连播 |
| 1:06 | 04 封 | 「已封存」标章落下，纸面微震、盖章音 |
| 1:16 | 05 分享 | 分享卡透视浮起，标注 900 × 1200 PNG |
| 1:26 | 06 电脑 | 宽屏画册 3D 翻入 |
| 1:37 | 片尾 | 隐私说明、体验地址、署名 |

转场点（双层交叉淡化）：9.4 / 26.9 / 40.0 / 56.0 / 66.0 / 76.0 / 86.0 / 97.0 秒。

成品已随仓库提供：`video/demo.mp4`（1080×1920，1 分 48 秒，38 MB）。重新渲染后输出到 `renders/final.mp4`，确认无误再覆盖 `demo.mp4`。
