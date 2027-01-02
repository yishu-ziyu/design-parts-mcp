# 镭射翻转收藏卡（`<dp-holo-flip-card>`）

## 来源与许可

- 机制参考：@Kubai087 的 Vibe Design Tips #018（https://vibedesign.tips/018-holo-card/）。
- 许可与原创声明：本零件仅吸收光学层次、双弹簧参数与六种全息质感的设计思路；全部 Web Component 源码、5 层星盘视差图形、程序化星尘遮罩与示例文案均为本库独立编写（MIT 许可），零外部依赖。

## 机制拆解

区别于库内现有的单面 `tilt-card`，`<dp-holo-flip-card>` 面向需要**双面信息承接、真实厚度感与多种金属/全息材质**的核心收藏卡场景：

1. **双弹簧倾斜与光源解耦**：倾斜角采用带轻微过冲的弹簧（Standard 档刚度 `140` / 阻尼 `15`，最大 `±12°`），反光光源采用临界阻尼弹簧（`160 / 25.3`）平稳追随指针且不过冲；离开指针后回落至 `(34%, 22%)` 室内顶灯位并叠加低幅双正弦轻摆。
2. **180° 翻转与实厚切片**：点击、轻点或键盘 `Enter` / `Space` 触发 `70 / 11` 弹簧翻转，翻转途中卡片沿 Z 轴抬升最高 `40px`，底部阴影同步收窄 `45%`；仅在 `|sin(turn)| > 0.04` 转动区间渲染 8 层实厚边切片，静置零多余图层消耗。
3. **5 层星盘视差窗口**：内部画框内置背景光晕（`+60px`）、慢转刻度盘（`+38px`, `9°/s`）、轨道环（`+24px`）、反向虚线环（`+14px`, `-18°/s`）与浮在表面前方的指针（`-10px`，按短弧弹簧追踪指针角度）。
4. **六种光学质感**：`prism`（棱镜蓝）、`rainbow`（虹彩 `color-dodge` + 微光栅）、`pearl`（珠光白四周 `multiply` 柔彩）、`sparkle`（240px 确定性 Canvas 亮片遮罩双层闪烁）、`chrome`（逆向高光液态银镜 + 浮雕压字）、`etched`（仅在光斑处显彩的同心微刻暗纹）。
5. **背面与防伪圆章**：背面镜像水平光源，带随转角旋转的 44px `conic-gradient` 全息防伪圆章、发行规格与条码。
6. **触屏安全与主题消费**：`touch-action: pan-y` 保留移动端纵向页面滚动，拖拽与轻点分离防误翻；外框与切换条直接消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font`。

## 用法

```html
<script type="module" src="./component/dp-holo-flip-card.js"></script>

<dp-holo-flip-card
  finish="prism"
  feel="standard"
  depth="standard"
  title="天轨典藏卡"
  subtitle="EDITION 018 · ASTROLABE"
  serial="NO. 0428 / 1000"
  holder="DESIGN STUDIO ARCHIVE"
></dp-holo-flip-card>
```

- 属性：`finish`、`feel`（`quiet|standard|lively`）、`depth`（`none|subtle|standard`）、`sway`（`on|off`）、`controls`（`bar|none`）、`flipped`、`title`、`subtitle`、`serial`、`holder`、`theme="dark"`、`reduced-motion`。
- 插槽：`slot="front"` 与 `slot="back"` 可替换默认正背面文案区块。
- 事件：`dp-flip`（`detail.flipped`）、`dp-finish`（`detail.finish`）。
- 方法：`flip()`、`setFinish(name)`、`replay()`。

## 和原版的差距

- 未引入 WebGL 流体全屏背景，以轻量径向环境光晕替代，确保作为独立组件嵌入任意业务页时零 WebGL 上下文开销。
- 厚度切片精简为 8 层（翻转时按需显隐），并去掉需系统授权的移动端陀螺仪倾角接入。
