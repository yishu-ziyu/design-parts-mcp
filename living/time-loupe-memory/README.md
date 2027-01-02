# 时间刻度回忆镜（`<dp-time-loupe-memory>`）

## 来源与许可

- 灵感参考：X 收藏 Time Loupe 按时间和地点翻回忆交互演示（https://x.com/i/status/2123125682477871407）。
- 实现说明：原演示无公开代码与许可声明。本零件的全部 Web Component 源码、高斯刻度曲线与临界阻尼吸附算法、12 幅原创 SVG 风物插画、光学圆镜视窗与文案均为独立原创编写，零外部依赖。

## 机制拆解

1. **光学圆镜聚焦视窗**：卡片视窗底层铺设轻柔焦宽幅风物画布，中央叠加一枚 `168px`（窄屏 `138px`）的 `1.12×` 锐利圆镜取景口，内置 12 向十字准星与柔光倒角高光；指针移入视窗时圆镜与画布反向微视差游走，拨动刻度切换时以 `0.96 → 1` 轻快对焦。
2. **高斯时间刻度放大镜（Time Loupe）**：下方 49 根竖向细刻度依每根到游标中心的距离按 `w = exp(-d² / 2σ²)` 实时拉长加亮；当前数据集中的每条回忆在对应锚点刻度下方标出微圆点；悬停轻掠产生柔和预览波峰，按住横向拖动跟手联动，松手按实时速度预测 `0.14s` 惯性并通过刚度 `260` / 阻尼 `28` 弹簧平滑吸附至最近锚点；静止后自动停止 `requestAnimationFrame` 零耗电。
3. **时间轴 / 地点簇双维过滤**：顶部分段开关在「时间轴」全量编排与「地点簇（海湾 / 古城 / 山谷 / 原野）」之间平滑切换；地点簇筛选抽屉使用 `grid-template-rows: 0fr → 1fr` 展开，收起时同步设置 `inert` 与 `aria-hidden="true"`。
4. **主题与无障碍**：全面消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font`；支持深浅双主题、减弱动效（`prefers-reduced-motion` 与 `reduced-motion` 属性）、滚轮微调与完整键盘无障碍（`role="slider"`、方向键、`PageUp/PageDown`、`Home/End`）。

## 用法

```html
<script type="module" src="./component/dp-time-loupe-memory.js"></script>
<dp-time-loupe-memory mode="time" cluster="all" value="4" spread="4.2"></dp-time-loupe-memory>
```

- **属性**：`mode`（`time` / `place`）、`cluster`（`all` / `bay` / `town` / `valley` / `plain`）、`value`（当前回忆索引）、`spread`（高斯放大镜半宽 `σ`，`2.0–7.5`）、`theme`（`light` / `dark`）、`reduced-motion`。
- **属性 / 方法**：`items`（可覆写自定义回忆数组）、`select(index)`、`setMode(mode)`、`setCluster(cluster)`、`replay()`。
- **事件**：`dp-scrub`（划过节点时派发）、`dp-change`（吸附或定格后派发）、`dp-filter`（维度或地点簇变更时派发）。

## 和原版的差距

- 原版演示面向真实相册照片与地图定位切片，本零件以 12 幅自绘轻量纯 SVG 风物插画与经纬水印替代外部位图，确保零网络依赖、暗色/换肤融合且可直接离线运行。
- 为适配桌面鼠标、触屏和键盘全场景，补充了悬停轻波峰、滚轮微调、`slider` 键盘导航、减弱动效降级与窄屏自适应布局。
