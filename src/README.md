# 重建交互图谱网页 / Rebuilding the atlas viewer

安装 Node.js 18 或更新版本及 npm，在本目录运行以下命令。Use Node.js 18 or newer and npm, then run these commands in this directory.

```sh
npm ci
npm run verify
```

`npm run verify` 从源码重新生成两个脚本，在内存中与发布版本逐字节比较。更改源码后使用 `npm run build` 更新 `../assets/atlas-app.js` 和 `../assets/atlas-data.js`。Verification compares both generated scripts with the release byte for byte in memory. After editing, run `npm run build` to update those two files.

| 文件 / File | 用途 / Purpose |
| --- | --- |
| `app.js` | 目录、搜索、双语卡片、导览和音频播放 / Navigation, search, cards, tours and playback |
| `scene.js` | 三维场景、点选和相机 / 3D scene, picking and camera |
| `anatomy.js` | 分组、配色和界面标签 / Grouping, palette and interface labels |
| `cards.json`、`tours.json` | 双语解剖卡片和课程导览 / Bilingual region cards and guided tours |

页面入口和样式可在上一级目录的 HTML 及 `assets/atlas.css` 中直接编辑。音频和三维模型单独分发。修改朗读文字时，请同时更新对应的 MP3。Edit the release HTML and `assets/atlas.css` directly. Audio and model assets are distributed separately. If narration text changes, update the corresponding MP3 recordings.
