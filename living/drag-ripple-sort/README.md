# 波纹避让拖拽排序（`<dp-drag-ripple-sort>`）

## 来源与许可

- 机制参考：[@Kubai087](https://vibedesign.tips/005-drag-ripple/) 的 Vibe Design Tips 第 005 期（Drag to reorder）。
- 实现说明：仅吸收其中的交互原则、抬起避让、落点细线与 `A × 0.7^n` 波纹衰减思路；组件源码、图标矢量、默认文案与双形态布局全部从零原创编写，零外部依赖。

## 机制拆解

1. **明确手势指针**：待拖项显示 `grab`，拖拽期间整个容器切换为 `grabbing`。
2. **抬起不挡落点**：纵向列表拖起时向右偏移 `14px` 并缩至 `0.90`；横向卡片栏拖起时上浮 `28px` 并缩至 `0.94`，同时原槽位平滑收拢。
3. **落点细线**：在当前目标间隙绘制一条 `2px` 细淡指示线（从中心向外展开并滑向新间隙）；经过拖拽项自身原位时自动隐藏，不制造视觉噪音。
4. **邻居衰减波纹**：以落点线两侧紧邻项为 `n = 0`，第 `n` 个邻居沿远离缝隙的方向位移 `A × 0.7^n`，并错开 `24ms × n` 启动弹簧（`k = 360, d = 29`，约 0.25s 稳定）。
5. **独立弹簧与安全取消**：跟手（`k = 520, d = 44`）、波纹（`k = 360, d = 29`）与落位回弹（`k = 420, d = 36`）各司其职；按 `Escape` 或拖出容器边界 76px 松手即取消并回弹原位。
6. **无障碍与减弱动效**：支持 `Space` / `Enter` 抓取、方向键调位、`Esc` 取消以及 `Alt + 方向键` 快移；开启 `reduced-motion` 或系统减弱动效后仅保留落点指示线。

## 用法

```html
<script type="module" src="./component/dp-drag-ripple-sort.js"></script>
<dp-drag-ripple-sort layout="list" ripple="8"></dp-drag-ripple-sort>
```

- 属性：`layout`（`list` / `dock`）、`ripple`（首项波纹像素，默认列表 `8` / 卡片栏 `10`）、`items`（JSON 数组 `[{ id, title, meta, icon }]`）、`theme="dark"`、`reduced-motion`。
- 事件：`dp-reorder`（`detail: { from, to, item, items }`）、`dp-cancel`（`detail: { index, item }`）。
- 方法：`replay()`（演示一次拖拽与波纹过程）、`reset()`（恢复初始顺序）。

## 和原版笔记的差距

- 原版演示包含独立图标 Dock 与卡片列表两套独立场景；本组件把两者收敛为同一个可切换 `layout` 的 `<dp-drag-ripple-sort>` 原生组件，并直接接入 `--dp-*` 语义主题令牌与移动端窄屏零溢出自适应。
