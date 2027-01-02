# 消息气泡材质（`<dp-message-bubbles>`）

## 来源与许可

- 参考来源：[@Kubai087](https://vibedesign.tips/012-message-bubbles/) · Vibe Design Tips #012（Message bubbles）。
- 许可与原创声明：仅吸收其中的气泡分组圆角合并、双伪元素尾巴交接、三种材质表达、物理点阵与弹簧整体位移思路；本目录内的原生 Web Component 源码、纯 CSS/SVG 霜雾天光背景、物理点阵计算与示例对话均为本库原创编写。

## 机制拆解

1. **发送者分组与圆角合并**：连续来自同一发送者的消息自动标记为 `single` / `first` / `middle` / `last`，组内间距压至 `4px`、组间保持 `14px`，相邻侧圆角在 `200ms` 内从 `20px` 平滑收紧到 `6px`。
2. **尾巴交接过渡**：在浅色与深色风格下，仅组尾气泡（`single` / `last`）通过 `::before` 弧块加 `::after` 底色挖空显示弯尾；新消息并入同一组时，前一条的尾巴在 `160ms` 内淡出，同时新落位的气泡接过尾巴。
3. **三种可切换材质**：
   - **浅色（light）**：实面高对比，用户气泡直接消费 `--dp-accent`，助手气泡消费 `--dp-surface-subtle`，随宿主主题无缝换肤。
   - **深色（dark）**：深色舞台叠加随垂直高度实时切片的青绿渐变（通过 `--top` 与 `--thread-h` 动态更新），气泡向上弹簧移动时色相随之流动。
   - **玻璃（glass）**：纯 CSS 多层天光积云底景 + `backdrop-filter: blur(22px) saturate(135%)` 霜雾玻璃片 + 内联 SVG 微颗粒噪声，采用纯合并圆角而不使用不透明遮罩尾巴。
4. **整体弹簧 FLIP 与物理点阵**：
   - 增删消息时记录各行位置，通过阻尼谐振子弹簧仅动画 `transform: translate3d`，从不动画 `top` / `height` / `margin`。
   - AI 回复先展示 `5×5` 连续亮度物理点阵（浅色拨弦波 / 深色双星轨 / 玻璃热扩散），随后展开气泡并错峰显字。
   - 删除中间气泡时，上方气泡错峰 `55ms` 落入空位并在触底瞬间以 22–30% 速度轻弹，若上下两段转为同发送者则自动合并分组。

## 用法

```html
<script type="module" src="./component/dp-message-bubbles.js"></script>
<dp-message-bubbles material="light"></dp-message-bubbles>
```

- 属性：`material`（`"light" | "dark" | "glass"`）、`lang`（`"zh" | "en"`）、`theme="dark"`、`reduced-motion`。
- 主题变量：完整消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font`。
- 事件：`dp-send`、`dp-reply`、`dp-delete`、`dp-material-change`。
- 方法：`setMaterial(m)`、`sendUserMessage(text)`、`triggerAiReply(text)`、`deleteBubbleByIndex(idx)`、`resetThread()`。

## 和原版的差距

- 原文包含 6 种材质（含 Canvas 像素抖动与 Aqua 高光）及长按上下文菜单；本零件聚焦最常用且可原生无缝融入现代 AI 应用的「浅色实面 / 深色渐层 / 玻璃霜雾」三套风格，并保留了最核心的分组圆角合并、尾巴 160ms 交接、5×5 物理点阵回复与中间删除错峰弹簧落位机制。
