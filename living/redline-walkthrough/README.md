# 设计红线标注走查层（`<dp-redline-walkthrough>`）

## 来源与许可说明

- 灵感参考：开源工具 [rjmahesh/ui-redline-walkthrough](https://github.com/rjmahesh/ui-redline-walkthrough) 与 X 分享帖（`https://x.com/i/status/2119815777390092352`）。
- 许可与原创声明：本零件为原创零依赖原生 Web Component，未复制外部源码或视频素材。实时 DOM 几何测量叠加引擎、同心圆角几何绘制、WCAG 2.1 对比度实时测算、红线/蓝图双视图与样卡界面全部独立编写。

## 机制拆解

### 1. 真实 DOM 测量驱动的 SVG 走查层
- 样卡采用真实语义化 HTML/CSS 排版（非静态图片或硬编码死坐标），叠加层通过 `getBoundingClientRect()` 与 `ResizeObserver` 换算出样卡各关键节点（外框、状态胶囊、标题、正文、内嵌指标托盘、操作按钮）相对于舞台画布的真实几何边界。
- 无论在 1440px 桌面端还是 366px 窄屏移动端，尺寸线、圆角弧标与对齐基线都会实时贴合真实像素边缘；窄屏下标注胶囊自动收束到安全边界内，避免横向溢出或文字裁切。

### 2. 五类独立工程走查层
| 图层键值 | 名称 | 标注内容 | 设计决策关注点 |
| --- | --- | --- | --- |
| `spacing` | 间距尺寸线 | 外框留白、组内行距、模块间距、按钮间隙 | 4px 栅格与「内紧外松」亲密性梯度 |
| `radius` | 内外圆角弧标 | 外卡 `R外 20px` 与内嵌按钮/托盘 `R内 8px` 同心弧与共享圆心 | `R外 = R内 + 边距`（20 = 8 + 12）消除转角光学挤压 |
| `typography` | 字号行高引线 | 标题 `17/24`、正文 `13/20`、等宽指标 `16/20`、徽标 `11/16` | 字阶层级、1.54× 中文行高透气度与 `tabular-nums` 防跳位 |
| `baseline` | 对齐基线 | 左侧光学对齐轴、右缘约束轴、按钮 `36px` 中轴线 | 单一左轴收敛视线，减少横向折返 |
| `contrast` | 对比度读数 | 实时读取前景与背景色计算 WCAG 2.1 相对亮度比值 | 标题守住 AAA（≥7:1），正文与主按钮守住 AA（≥4.5:1） |

### 3. 红线模式 vs 蓝图模式
- **红线模式（`redline`）**：保留真实样卡的表面层次、文字与主题换肤，叠加朱红工程标尺与半透明距离色带。
- **蓝图模式（`blueprint`）**：舞台切入深海青图网格底板，样卡剥离阴影与表层填充退化为结构线框与青白标尺，专注审视盒模型与几何比例。

### 4. 动效与无障碍
- 标线进场使用 SVG `stroke-dashoffset` 逐笔绘出（`420ms cubic-bezier(0.22, 1, 0.36, 1)`，同层错峰 `48ms`），标注胶囊从 `scale(0.94)` 落位。
- 开启 `reduced-motion` 或系统 `prefers-reduced-motion: reduce` 时，所有标线直接呈现并暂停自动巡演。
- 支持键盘 `←` / `→` 切步、`1`–`5` 单开图层、`0` 全部叠加、`Space` 启停自动巡演、`B` 切换蓝图模式。

## 用法

```html
<script type="module" src="./component/dp-redline-walkthrough.js"></script>
<dp-redline-walkthrough mode="redline" layer="spacing"></dp-redline-walkthrough>
```

- **属性**：
  - `mode`：`"redline"`（默认）| `"blueprint"`
  - `layer`：`"spacing"`（默认）| `"radius"` | `"typography"` | `"baseline"` | `"contrast"` | `"all"`
  - `autoplay`：布尔属性，开启自动巡演（每步 3200ms）
  - `theme`：`"light"`（默认）| `"dark"`
  - `reduced-motion`：布尔属性，关闭绘线动画与自动巡演
- **方法**：`setLayer(layer)`、`setMode(mode)`、`next()`、`prev()`、`play()`、`pause()`、`replay()`
- **事件**：`dp-layer-change`（`detail: { layer, mode, index }`）、`dp-mode-change`（`detail: { mode }`）

## 和原版的差距

- 原版 `ui-redline-walkthrough` 侧重将「改前/改后」两张静态 UI 截图导出为 MP4 走查视频；本组件将其重塑为可直接嵌入设计系统文档与评审台的实时交互式 Web Component，并新增实时 DOM 几何测量、蓝图结构模式、实时 WCAG 对比度测算与分步设计决策卡。
