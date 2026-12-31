# 语音状态辉光（`<dp-voice-orb-states>`）

输入框底部一层随声音起伏的光。目录名叫 voice-orb-states，实物不是圆球，是贴着输入框下沿的一座光丘。和库里的 `voice-listening`（声波条）是两种东西。

## 来源

- 原帖：https://x.com/Jakubantalik/status/2123457524070273426
- 原站：https://libraries.dev/voice
- 上游仓库：https://github.com/Jakubantalik/Libraries.dev ，`packages/voice-glow`

## 许可

MIT，`Copyright (c) 2026 Jakub Antalik`。2026-12-31 打开仓库根目录 `LICENSE` 读过全文，全文见本目录 `LICENSE` 与组件文件头。
仓库里另有 `LICENSE-MODEL.md`（情绪识别等模型另行授权），本零件没有使用任何模型。
原站把 mosaic、dots、lines、情绪、处理中标为 Pro；这几项按公开演示画面自行编写，没有取用上游这部分代码（包括历史版本）。

| 部分 | 出处 |
|---|---|
| 配色（平静态深/浅两组）、七个光团位置与尺寸、指针吸附弹簧、4×4 抖点网格 | 改写自上游 MIT 源码 |
| 渲染器、五种外观的绘制、处理中扫动与尘点、情绪配色、飞入飞出、卡片与按钮 | 本仓库自写 |

## 用法

```html
<script type="module" src="./dp-voice-orb-states.js"></script>
<dp-voice-orb-states theme="dark" look="dither" source="mic"></dp-voice-orb-states>
```

- `look`：`glow`（默认）/ `dither` / `mosaic` / `dots` / `lines`
- `state`：`idle` / `listening` / `processing`
- `mood`：`positive` / `negative`，不写为平静。由宿主自己判断后设置
- `source="mic"`：用真实麦克风；不写时播放演示起伏。宿主也可以直接给 `el.level`（数值或返回 0–1 的函数）
- 事件：`dp-voice-state`、`dp-voice-add`、`dp-voice-error`
- 处理完由宿主把 `state` 设回 `idle` 或 `listening`

## 和原版的差距

- 没有自带情绪识别模型，也没有语音转文字。
- 辉光外观没有原版那条弯曲、带色散的光带和扭曲滤镜。
- mosaic / dots / lines 是看演示画面仿的，颗粒节奏和原版不完全一样。
- 只做了聊天输入框这一种尺寸，没做手机屏和录音胶囊两种。
- 真实麦克风没有实机录过音，只用合成音频流验证过采样链路和拒绝授权的处理。
