# 可变字体交互实验室（`<dp-variable-font-lab>`）

## 来源与许可

- 灵感来源：X 收藏中的 Allo 可变字重与圆度字体交互展示（https://x.com/i/status/2122329345670988258）。
- 许可与原创声明：无公开源码或外部字体文件复用。本组件全部源码、参数化矢量字形引擎、双层舞台、预设配置与示例文案均为原创实现，零外链字体依赖。

## 机制拆解

1. **零外链参数化矢量字形引擎**：
   - 在统一 `100×120` 几何字框（`CAP = 16`、`X-H = 40`、`BASE = 86`）内覆盖 `A–Z`、`a–z`、`0–9` 及常用标点，超出字符表的文字（如中文）平滑回退为系统字体并同步字重。
   - **字重（`wght` 100–900）**：连续映射主笔画厚度 `3.4–16.4`，并结合预设笔画对比度调节横画粗细。
   - **圆度（`ROND` 0–100%）**：每一条直笔画通过旋转圆角矩形绘制，`rx` 从 `0`（利落平切）连续变化至 `strokeWidth / 2`（完整半圆胶囊）；所有闭合字肚与开放弧线按圆度连续插值转角半径与端帽形状，绝无 50% 跳变。
   - **端帽剖面标尺**：舞台右上角实时放大展示单根笔画的粗细与端帽圆角变化，即便输入纯中文也能直观看清圆度形态。
2. **双层同步试打舞台**：
   - 顶部支持直接输入任意词句（支持 `\n` 双行预览，直观观察行高）并附快捷样词切换。
   - 下方为真实可编辑多行段落，实时应用 `font-family`、`font-weight`、`font-variation-settings`、`letter-spacing` 与 `line-height`。
3. **预设插值与即时打断**：
   - 内置「编辑衬线」「温暖圆体」「精密等宽」三套预设，切换时以 `340ms` 三次缓出插值同步过渡四轴数值与字形几何；拖动任意滑块立即取消过渡，零阻力跟手。
   - 底部实时生成当前 CSS 字体声明，支持一键复制（带 Clipboard API + 降级回退与成功回执）。

## 用法

```html
<script type="module" src="./component/dp-variable-font-lab.js"></script>
<dp-variable-font-lab preset="rounded" guides="on"></dp-variable-font-lab>
```

- 属性：`preset`（`rounded` | `editorial` | `mono`）、`weight`（100–900）、`roundness`（0–100）、`tracking`（-0.06–0.20）、`leading`（0.95–1.85）、`sample`、`guides`（`on` | `off`）、`theme="dark"`、`reduced-motion`。
- 方法：`setPreset(name, animate)`、`setAxes({ weight, roundness, tracking, leading })`、`reset()`、`getCssDeclaration()`、`copyCss()`、`replay()`。
- 事件：`dp-change`（携带四轴数值、样词与 CSS 声明）、`dp-copy`（携带已复制的 CSS 文本）。

## 和参考展示的差距

- 原展示使用真实商业可变字体文件（包含完整 OpenType 曲线、字偶距与光学尺寸微调）；本组件为保证零外链与离线可用，改用自绘几何参数化矢量字形呈现 `wght` 与 `ROND` 的核心视觉变化，并配合系统字体栈驱动下方多行真实排版。
- 若项目已引入真实支持 `ROND` 轴的 `.woff2` 可变字体，直接复制组件底部的 CSS 声明并替换 `font-family` 即可无缝接入。
