# AI Agent 单曲线多态加载器（`<dp-agent-loaders>`）

## 来源与许可

- **机制来源**：Vibe Design Tips 第 031 期 *Agent loaders*（作者 `@Kubai087`，演示页：<https://vibedesign.tips/031-agent-loaders/>）。
- **原创说明**：本零件仅吸收 031 期中的核心交互机制与数学参数思路（240 点等弧长重采样变形、不透明表面混色防结珠、终态逐笔绘勾与阻尼轻抖叉号、单色墨迹规范等），全部曲线生成器、Canvas 渲染循环、Web Component 组件结构与中文语义文案均为本库原创自写，零外部依赖，随本仓库许可分发。

## 机制拆解

1. **等弧长重采样与连续变形**：每条闭合曲线在 `64×64` 逻辑方框内生成并重采样为 240 个等弧长点；状态切换时逐点在 `520ms` 内按 cubic ease-out 插值过渡，速度、自转角速度与导轨明度按帧指数平滑逼近（常规 `dt×7`，进异常 `dt×16`，进完成 `dt×4`），光首永不跳帧。
2. **不透明混色防结珠**：导轨与渐变拖尾不使用半透明 alpha 叠加，而是实时读取当前卡片底色与墨色做不透明 RGB 线性混合（导轨 `16%`，拖尾色阶按 `s^1.6` 增浓、线宽从 `2.8u` 按 `s^1.1` 增至 `5.2u`），确保圆头线段重叠处不发黑结珠。
3. **七态语义映射**：覆盖 `thinking`（思考）、`searching`（检索）、`tooling`（工具调用，兼容 `working`）、`writing`（写入）、`waiting`（等待）、`done`（完成）与 `error`（异常）。进入终态时，轨迹先 `240ms` 淡出，`140ms` 起用 `420ms` 逐笔绘出 `4.8u` 对勾或叉号，叉号落笔后附带 `1.6·sin(14πt)·e^(-7t)` 阻尼轻抖。
4. **十套曲线族与单循环节电**：内置玫瑰线、双纽线、万花尺、超椭圆、波纹环、月相、三体轨、开普勒进动轨、洛伦兹吸引子与极简环 10 套算法；单态与全态并排对比共享同一个 `requestAnimationFrame` 循环，并结合 `IntersectionObserver`、`visibilitychange` 与 `reduced-motion` 自动停帧。

## 用法

```html
<script type="module" src="component/dp-agent-loaders.js"></script>
<dp-agent-loaders state="thinking" family="rose"></dp-agent-loaders>
```

- **属性**：`state`、`family`、`layout="single|compare"`、`pace`、`controls="none"`、`theme="light|dark"`、`reduced-motion`。
- **方法**：`setState(s)`、`setFamily(f)`、`replay()`、`runDemo()`、`stopDemo()`。
- **事件**：`dp-state-change`、`dp-family-change`、`dp-layout-change`。
- **换肤令牌**：真实消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font`，画布混色随宿主主题自动同步。

## 和原版的差距

- 原版 031 聚焦 5 个基础状态（Thinking / Working / Waiting / Done / Error）和 12 套曲线族；本零件面向常见中文 Agent 场景细分为 7 态（拆分检索与写入），并精选实现 10 套代表性曲线族（保留玫瑰线、双纽线、万花尺、超椭圆、波纹环、月相、三体轨、进动轨、洛伦兹、极简环）。
- 新增「全态并排对比」视图与一键「演练一轮」多步回合回放，方便在同一组件里直接做方案选型与节奏调校。
- 未包含原版开发期全量 15 项微调滑块面板，收敛为节奏倍率、尾迹占比与线宽比例三项常用控件。
