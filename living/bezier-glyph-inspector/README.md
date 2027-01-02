# 字形贝塞尔解剖台（`<dp-bezier-glyph-inspector>`）

## 来源与实现说明

- 灵感来源：X 收藏 209（https://x.com/i/status/2077014950346953094）分享的 `makingsoftware.com/chapters/how-to-make-a-font` 交互式造字图解。
- 许可与原创性：零外部代码拷贝与字体文件依赖。四枚 1000 UPM 字形标本（`a` / `g` / `S` / `永`）、三次贝塞尔解析曲率梳引擎、非零环绕低分像素光栅化器与实时同步预览工作台均为原创原生 Web Component 实现。

## 机制拆解

1. **1000 UPM 字形与非零环绕规则**：
   - 采用标准造字坐标系（Y 轴向上，Ascender `800` / Cap `720` / x-height `520` / Baseline `0` / Descender `-200`）。
   - 加载时自动校验每条闭合轮廓的有向面积：外轮廓统一顺时针（`+1`）、内孔统一逆时针（`-1`），因此 `a`/`g` 的字肚内孔干净镂空，而汉字 `永` 的五组交叉笔画轮廓在 `fill-rule="nonzero"` 下自动融墨无白洞。
2. **解析曲率梳（Curvature Comb）**：
   - 对每段非直线三次贝塞尔曲线按 20 等分直接求一阶导 $B'(t)$ 与二阶导 $B''(t)$，计算带符号曲率 $\kappa(t) = \frac{x'y'' - y'x''}{(x'^2 + y'^2)^{3/2}}$。
   - 沿法线方向绘出刺毛与包络面，并用主题强调色（外凸）与琥珀色（反弯/内凹）区分曲率正负号；在 `S` 脊柱中段能直观看见曲率归零并换侧，在尖角或按住 `Alt` 破坏共线处立刻标出折断提示环。
3. **低分辨率像素格光栅化命中（Grid Fitting）**：
   - 支持 `16 / 20 / 24 PPEM` 三档像素网格；对每个像素单元中心点 `(col + 0.5, row + 0.5)` 执行非零环绕多边形命中测试，命中的像素格高亮并标出中心采样点，同时同步绘制右侧真实单色点阵缩略图。
4. **视觉过冲（Overshoot）与小字号同步重绘**：
   - 在 `Cap`、`x-height` 与 `Baseline` 外侧以 `±18 UPM` 琥珀微带标出视觉过冲区间。
   - 拖动任意锚点或手柄时，右侧 `72px` 实体轮廓、`32/20/14/11px` 上下文样词与低分点阵缩略图在同一帧同步更新。

## 用法

```html
<script type="module" src="./component/dp-bezier-glyph-inspector.js"></script>
<dp-bezier-glyph-inspector glyph="a" comb="on" grid="off" metrics="on" ppem="20"></dp-bezier-glyph-inspector>
```

- 属性：`glyph`（`a | g | S | 永`）、`comb`（`on | off`）、`grid`（`on | off`）、`metrics`（`on | off`）、`ppem`（`16 | 20 | 24`）、`theme="dark"`、`reduced-motion`。
- 方法：`selectGlyph(id)`、`resetGlyph()`、`setOverlay(name, enabled)`、`replay()`。
- 事件：`dp-change`（含 `glyph`、`nodeIndex`、`modified`、`hitPixels`）、`dp-glyph`、`dp-overlay`。

## 和原版图解的差异

- 原文将贝塞尔锚点、曲率梳、过冲与像素网格拆成多段文章内嵌图；本零件将四项核心概念整合在同一块双向联动的可交互解剖台上，并补充了中文字形 `永` 的多轮廓非零环绕标本、平滑/尖角现场切换以及完整键盘微调操作。
