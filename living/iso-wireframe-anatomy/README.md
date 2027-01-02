# 等距线框解剖图（`<dp-iso-wireframe-anatomy>`）

## 来源与实现说明

- 参考灵感：https://x.com/i/status/2109182449179836579（可旋转拆层的等距线框图解演示，无公开源码与许可声明）。
- 实现方式：全部代码、4 层界面解剖 SVG 线框、CSS 3D 公告牌化导轨与交互说明均在本库独立原创编写，零外部依赖。

## 机制拆解

- **对称 Z 轴拆层**：4 层线框板（底板层 / 状态引擎层 / 表面材质层 / 交互反馈层）按 `translateZ((index - 1.5) * spread)` 排布，拖动 0–72px 滑块或切换「爆炸图 / 收合」时沿中心对称展开与收拢，画面重心不跳动。
- **公告牌化垂直导轨**：四角 Z 轴虚线连接杆采用 `translate3d(cx, cy, -1.5 * spread) rotateZ(-yaw) rotateX(90deg)`，无论偏航角如何旋转，1.5px 细线始终正对视口且不会因侧看消失；收合至 ≤ 2px 时自动淡出。
- **拖拽旋转与点击区分**：使用 Pointer Capture 跟踪拖拽增量更新 `yaw` 与受限 `pitch`（18°–78°）；仅当位移 ≥ 5px 才进入轨道旋转，轻点线框板直接命中并聚焦对应图层。
- **按需驱动 rAF**：阻尼插值在收敛至 `< 0.04` 后自动停帧归零，静止状态零 CPU 占用；组件卸载时清理所有帧回调、定时器和事件监听，重新挂载自动恢复。
- **三种渲染风格与主题换肤**：内置极简线框、工程蓝图、半透实面三套视觉风格，全面消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font` 八项令牌并支持深浅双主题与减弱动效。

## 用法

```html
<script type="module" src="./component/dp-iso-wireframe-anatomy.js"></script>

<dp-iso-wireframe-anatomy
  mode="exploded"
  wire-style="wireframe"
  spread="46"
  selected="feedback"
></dp-iso-wireframe-anatomy>
```

- **属性**：`mode`（`exploded` / `collapsed`）、`wire-style`（`wireframe` / `blueprint` / `translucent`）、`spread`（`0`–`72`）、`selected`（`base` / `state` / `surface` / `feedback` 或 `1`–`4`）、`yaw`、`pitch`、`theme="dark"`、`reduced-motion`。
- **方法**：`resetView()` 复位默认视角；`replay()` 演播收合→逐层聚焦→展开过程。
- **事件**：`dp-layer-select`、`dp-mode-change`、`dp-style-change`、`dp-spread-change`、`dp-orbit`。

## 和参考演示的差距

- 为保证零依赖与高清晰矢量线框，采用纯 CSS 3D + SVG 实现而非 WebGL 网格渲染，不提供复杂曲面模型或实时阴影贴图。
- 面向设计系统与工程文档拆解，补充了键盘全控、深浅主题与外部 `--dp-*` 令牌换肤能力。
