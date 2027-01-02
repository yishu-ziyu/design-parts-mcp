# 分层波形光（`<dp-layered-wave-light>`）

面向 Bento 卡片组的分层波形内发光组件：悬停、移动指针或键盘聚焦时，在卡片内部逐层点亮深色底晕、双撞色波段、亮斑、绕边双彗星、指针朝向白边高光与 8×8 Bayer 有序抖动像素，并在卡片外侧浮现参数化微点场；内置撞色色板与五项滑块调参栏，深浅双主题与减弱动效均开箱可用。

## 来源与许可

- 机制灵感：@Kubai087 — Vibe Design Tips 034: Layered Wave Light（https://vibedesign.tips/034-bento-cards/）
- 实现方式：参考 034 期提出的分层光效思路与默认参数区间，全部 WebGL2 片元着色器、Web Component、Bento 示例内容与调参栏均独立原创编写，未复制上游源码或素材。

## 机制拆解

1. **无折痕四边平滑深度**：不用普通圆角矩形真距离（会在对角产生 X 形折痕），改用四边内距指数求和 `depth = max(-K * log(Σ exp(-e_i / K)), 0)`（`K = 18`），让角部光晕自然叠加。
2. **闭环整数谐波时钟**：33.6 秒主循环 `loop ∈ [0, 1)`，各层波动均以整数倍 `2π * n * loop` 驱动，既彼此错拍又不出现首尾跳变；流速滑块只缩放时间步进速率，调节不跳帧。
3. **七层错拍光效叠加**：
   - **底晕（Stain）**：最宽最慢，把底色拉向色板最深色；
   - **双撞色（Hue A / B）**：用窄边界 `smoothstep(-0.22, 0.22, ...)` 沿边缘交接，避免混浊灰区；
   - **亮斑（Bright）**：窄而快的浅亮色斑沿边掠过；
   - **双彗星（Comets）**：两枚高斯光斑半圈错峰绕边巡航；
   - **白边高光（Edge Sheen + Rim）**：在彗星经过处与靠近指针一侧增强；
   - **有序抖动像素（8×8 Bayer）**：按局部光强与 Bayer 矩阵阈值逐格点亮 70% 小方块，无杂乱噪点；
   - **外溢微点场（Outside Dots）**：12 px 网格距边 5 px 起渐隐，随色板在环波（Rings）、晶格（Lattice）、漫波（Waves）、旋臂（Arms）间平滑切换。
4. **内容保护与深浅分治**：内容落在同心圆角亚克力片上，着色器实时读取 `[data-keep]` 盒坐标并按内 8 px 至外 64 px 柔边压暗光线；深色模式走指数柔化加光，浅色模式改走归一化染色与近距柔灰影，彻底避免白底加光发白。

## 用法

```html
<script type="module" src="component/dp-layered-wave-light.js"></script>
<dp-layered-wave-light
  palette="lagoon"
  intensity="75"
  hue-width="60"
  dot-reach="150"
  flow="100"
  text-guard="55">
</dp-layered-wave-light>
```

| 属性 | 取值 | 默认 | 说明 |
|---|---|---|---|
| `palette` | `lagoon` / `aurora` / `halo` / `spark` / `frost` / `citrus` | `lagoon` | 撞色色板与对应外场点阵公式 |
| `intensity` | `0`–`100` | `75` | 光效与外溢点阵总强度（%） |
| `hue-width` | `20`–`120` | `60` | 色带向内衰减宽度（px） |
| `dot-reach` | `40`–`260` | `150` | 外溢微点扩散半径（px） |
| `flow` | `0`–`200` | `100` | 波动时钟流速倍率（%） |
| `text-guard` | `0`–`100` | `55` | 文字内容区光线压暗保护强度（%） |
| `theme` | `light` / `dark` | `light` | 浅色染色 / 深色加光外观 |
| `reduced-motion` | 布尔属性 | 无 | 冻结波形时钟于静态帧，仍支持悬停点亮 |
| `fallback` | 布尔属性 | 无 | 强制切入无 WebGL 静态渐变与点阵降级态 |
| `hide-controls` | 布尔属性 | 无 | 隐藏内置调参栏，仅展示 Bento 卡片组 |

支持通过宿主注入 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font` 完成整体换肤；组件方法提供 `reset()` 与 `replay()`，交互变更派发 `dp-change` 事件。

## 和原版演示的差距

- 演示原型面向单张交互卡配全屏侧栏；本零件将其重构为可直接嵌入页面的单文件三卡 Bento 网格组件（单 WebGL2 画布同时托管多张卡片与各自的外溢点阵），内置精简调参栏并适配 366 px 窄屏单列折叠。
- 卡片外轮廓与内部亚克力片均随 `--dp-radius` 保持同心圆角关系，并在无 WebGL2 或上下文丢失时退回纯 CSS 撞色渐变与微点底纹。
