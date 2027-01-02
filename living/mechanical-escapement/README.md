# 机械擒纵原理台（`<dp-mechanical-escapement>`）

## 来源与许可说明

- 灵感来源：Bartosz Ciechanowski 交互式科普长文《Mechanical Watch》（https://ciechanow.ski/mechanical-watch/）中的核心叙事法则——「先让你亲手拨一下，再一层层拼出整套擒纵机构」。
- 原创与许可：本目录全部源码、几何绘制、交互逻辑与中文说明均为零依赖独立原创编写，未复制任何外部代码、矢量素材或原文案。

## 机制拆解

### 1. 三层渐进拼装

| 层级 | 装入部件 | 读者亲眼看到的物理后果 |
| --- | --- | --- |
| ① 仅发条盒 | 24 齿发条盒 + 螺旋主发条 + 止逆棘爪 | 拖动上弦松手后，扭矩无阻拦倾泻，约 0.9 秒内转速飙升并泄空全部储能 |
| ② + 擒纵轮 | 双层过轮（10 齿/20 齿）+ 15 齿瑞士棍齿擒纵轮 | 齿轮组只提供 4.8× 升速传动，擒纵轮高速空转，依然无法等时计时 |
| ③ + 叉与摆轮 | 红宝石瓦瑞士杠杆擒纵叉 + 限位销 + 游丝摆轮 | 摆轮以固定周期（2.5 拍/秒）往复摆动，每半周期过零点时执行「锁止 → 释锁 → 传冲 → 落锁」，每次精准放行 12°（半个齿） |

### 2. 直接操作与观测工具

- **亲手拨动上弦**：在画布左侧发条盒上按住旋转拖动（或轻点）即可收紧内部螺旋发条并提升储能；也可点「上弦 +35%」或键盘聚焦画布后按 `Space` / `↑`。
- **0.2× 慢动作**：将时间倍率降至 1/5（0.5 拍/秒），配合右上角四段微循环指示器，看清红宝石瓦的白色**锁面**如何死锁齿轮、金色**冲面**如何在齿尖滑过时给出脉冲。
- **受力传导箭头**：按当前储能与微阶段实时绘制发条扭矩弧、齿轮啮合推力、锁面阻挡反力、冲面推力与游丝回弹力。
- **主题与减弱动效**：完整响应 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font` 与 `theme="dark"`；开启 `reduced-motion` 后停止连续 rAF 循环并显示「单步推进」按钮。

## 用法

```html
<script type="module" src="./component/dp-mechanical-escapement.js"></script>
<dp-mechanical-escapement stage="3" speed="1" forces="on" energy="72"></dp-mechanical-escapement>
```

- **属性**：`stage`（`"1" | "2" | "3"`）、`speed`（`"1" | "0.2"`）、`forces`（`"on" | "off"`）、`energy`（`0`–`100`）、`theme`（`"light" | "dark"`）、`reduced-motion`。
- **方法**：`wind(deltaPct)`、`stepOnce()`、`setStage(n)`。
- **事件**：`dp-stage-change`、`dp-wind`、`dp-tick`、`dp-speed-change`、`dp-forces-change`。

## 和原版文章的差异

- 原版长文采用 3D WebGL 逐段拆解几十个零件；本零件将其提炼为单屏可嵌的 2D 精密平面原理台，用 3 个可随时来回切换的拼装层浓缩核心因果链，便于作为独立组件嵌入科普页或产品文档。
