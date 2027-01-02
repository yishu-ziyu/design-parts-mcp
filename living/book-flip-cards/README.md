# 3D 翻页书本卡片（`<dp-book-flip-cards>`）

## 来源与许可

- 机制参考：[@Kubai087](https://vibedesign.tips/006-book-cards/) 的 Vibe Design Tips 第 006 期（Book cards）。
- 实现说明：吸收其静止零异样、静止外盒防抖动命中、错峰弹簧开合、预模糊双投影交叉淡化与页间夹角遮影机制；全部代码、三套封面风格、内嵌矢量图与文案均为从零原创编写，零外部依赖。

## 机制拆解

1. **三种封面风格**：
   - **纸面默认卡（`paper`）**：直接消费 `--dp-surface`、`--dp-line`、`--dp-ink`、`--dp-muted`、`--dp-accent`，静止时与普通产品卡片完全一致。
   - **布面精装书（`cloth`）**：纯 CSS 斜纹织布质感、顶缘高光倒角、压凹书脊线、衬线标题与齐平深色封底，配暖米色内页。
   - **文档卷册（`doc`）**：等宽章节编号与版本号、细线几何示意图（单点强调色）与极简标题。
2. **防指针抖动外盒**：静态外层 `<button>` 承载 `perspective: 1100px`、指针命中与焦点环；封面、内页、封底与投影全部设置 `pointer-events: none`，封面翻起时绝不会让指针脱靶抖动。
3. **错峰弹簧扇展**：封面与第 `n` 张内页按 `angle(n) = A × 0.7^n` 展开，开场延迟 `28ms × n`，合拢倒序延迟 `28ms × (N - n)`；每个页面独立弹簧（`k = 240, ζ = 0.86`），中途离场按当前角速度无缝回弹，并由单个 `requestAnimationFrame` 统一驱动且静止即停机。
4. **不动画 `blur` 的双投影延展**：摒弃翻开后会露空心环的 `box-shadow`，在背后叠放静止态与翻开态两组预模糊实心投影，仅用弹簧交叉淡化 `opacity` 与 `transform`。
5. **页间夹角遮影**：每页覆盖从书脊出发的暗度渐变，按前后页实时夹角 `gap` 计算 `clamp(gap / 6, 0, 1) × max(0, 1 - gap / 30)`，刚掀起时有层次阴影，张开后自然受光。
6. **无障碍与减弱动效**：整张卡仍是单一原生 `button`，内页标记 `aria-hidden="true"` 不污染读屏树；`:focus-visible` 同步翻开并保持焦点环贴合静止边界；`reduced-motion` 下改为封面轻抬 `2px` 与投影平滑淡换。

## 用法

```html
<script type="module" src="./component/dp-book-flip-cards.js"></script>
<dp-book-flip-cards variant="showcase" hinge="left" intensity="book" pages="4"></dp-book-flip-cards>
```

- 属性：`variant`（`showcase` / `paper` / `cloth` / `doc`）、`hinge`（`left` / `right` / `top`）、`intensity`（`subtle` / `book` / `dramatic`）、`pages`（`2` / `4` / `6`）、`theme="dark"`、`reduced-motion`。
- 事件：`dp-open`（`detail: { index, title, style, open }`）、`dp-select`（`detail: { index, title, style, pinned }`）。
- 方法：`replay()`（依次演示三张卡片的翻开与合拢）。

## 和原版笔记的差距

- 原版演示含超椭圆 `clip-path` 与可选动态 ASCII 封面扩展；本组件优先聚焦最通用的纸面、布面精装与文档卷册三种零依赖标准封面，并完整接入 `--dp-*` 主题令牌与 366px 窄屏单列自适应。
