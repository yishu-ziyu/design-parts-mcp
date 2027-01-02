# 滚动驱动的五种卡片交互（`<dp-scroll-cards>`）

## 来源与许可

- **设计机制来源**：Vibe Design Tips 第 019 期《Scroll cards》（作者 `@Kubai087`，演示地址：https://vibedesign.tips/019-scroll-cards/）。
- **原创声明**：本零件只吸收 019 期笔记中总结的五种滚动交互机制、核心数学公式与响应式/减弱动效原则；Web Component 源码、样式令牌接入、五套交互驱动逻辑、内置原创矢量图形与中文示例文案全部独立编写，未使用原作代码或任何第三方图片素材。随本仓库许可分发。

## 机制拆解

五种模式全部遵守同一条原则：**用单一连续进度 `p = clamp((scrollTop - start) / distance, 0, 1)` 驱动 `transform`、`opacity` 与 `clip-path`**，不劫持滚轮、不用滚动触发定时动画，随时停住即定格，反向回滚即原路复原：

1. **叠卡（`stack`）**：4 张带柔和底色的卡片依次吸顶并错开 14px 露出前卡顶边；随着后卡压上，前卡绕顶边中点按 `scale = 1 - k * 0.05` 退后并叠加 `k * 0.12` 压暗层，末卡吸顶后保留缓冲行程再离场。
2. **飞牌堆（`deck`）**：5 张居中牌叠放，前 4 张随 `t = clamp(raw - i, 0, 1)` 沿抛物线左右交替飞出并绕底边旋转 ±16°，后排最多三层依次以 `14px` 纵距、`0.05` 缩差与 `0.04` 压暗浮起补位，末张落定停驻。
3. **定格横廊（`gallery`）**：吸顶舞台内 7 张横排标本卡直接做 `translateX(-p * overflow)` 1:1 线性平移（不加缓动，把纵向滚动原汁原味转成横向浏览），底部配 2px 静默进度细条。
4. **封面流（`coverflow`）**：7 张无文字方封置于 `1400px` 透视舞台，借助 `c = floor(r) + smoothstep(fract(r))` 让每张封面在正中短暂停驻；按距中心位次 `d = i - c` 计算平移、±30° `rotateY`、缩放（下限 0.6）与压暗层，底部圆点按 `1 - |d|` 联动点亮并支持点击直达。
5. **画幅展开（`expand`）**：5:3 居中画框经由 `clip-path: inset(...)` 配合 `cubic-bezier(0.45, 0, 0.25, 1)` 展满视口，开场标题双倍速淡出上移；画面拆分为天空背景、后景大字、前景山脊裁切层与前景短句四层，满屏后按 `0.25×` 与 `0.5×` 产生前后景深；尾段下一章白卡顶圆角由 24px 展平并上盖压暗 35%。

## 用法

```html
<script type="module" src="component/dp-scroll-cards.js"></script>
<dp-scroll-cards mode="stack" pace="standard"></dp-scroll-cards>
```

### 属性与方法

- `mode`：`stack` | `deck` | `gallery` | `coverflow` | `expand`（默认 `stack`）
- `pace`：`short` | `standard` | `long`（对应 019 期紧凑/标准/舒缓三档滚动行程）
- `theme`：`light` | `dark`
- `reduced-motion`：布尔属性，启用后退化为无吸顶、无 3D/飞出的普通流（叠卡/飞牌退为纵向列表，横廊/封面流退为原生横向吸附滚动，画幅展开退为静态完整画面）
- `controls="none"`：隐藏组件自带的顶部模式栏与底部进度控制条
- 方法：`play()`、`pause()`、`replay()`；属性 `el.progress`（`0..1`）可读写
- 事件：`dp-mode-change`、`dp-progress`

### 主题令牌

完整响应 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font`。

## 和原版整页演示的差距

- 原版演示运行在全窗口长页的 `100svh` 视口下，使用外置摄影图与 Newsreader / Geist 字体；本零件收进内嵌可滚舞台容器（并同步配进度滑块与自动滚播），方便在组件货架、产品文档或参数评审中直接体验，无需占满整页。
- 为保持零外部资源依赖与版权清晰，卡片与画幅展开的画面全部采用原创多图层矢量插画，并针对 `1440×900` 桌面与 `366×800` 窄屏做了等比缩尺适配。
