# 滚动叙事图表（`<dp-scrollytelling-chart>`）

## 来源与许可

- 灵感来源：数据叙事类网站（如 https://pudding.cool/）常见的「左文右图、图表吸顶、同一批圆点随章节重排」交互写法。
- 许可与原创声明：仅借鉴叙事绑定这一互动结构；组件代码、48 点社区图书角示例数据、四态几何布局算法、视觉样式与中英文文案全部原创自写，零外部依赖，未复制任何第三方源码或素材。

## 机制拆解

**布局与响应式**：
- 容器内部使用 CSS Container Queries（`@container (max-width: 620px)`），而非全局视口断点，嵌入窄栏同样自适应。
- 宽屏（> 620px）为 `5fr : 7fr` 左文右图，右侧 `.figure` 通过 `position: sticky; top: 0` 吸顶。
- 窄屏（≤ 620px，含 366px 手机视口）切换为纵向 Flex，`.figure` 设 `order: -1` 吸顶固定 290px 高，文字卡片在下方自由滚过，零横向溢出。

**身份连续的四态重排（同一批 48 个 SVG `<g class="dot">`）**：
1. **混沌星团**：按确定性种子高斯分布在画布中心，中性灰填充并带轻微异步漂移。
2. **聚簇着色**：4 类各 12 点按黄金角向日葵螺旋（`2.399963 rad`）在 2×2 象限聚拢，填充色在 500ms 内过渡到类别色，底部图例淡入。
3. **双轴散点与趋势线**：落入「每周开放时长 × 月借阅量」坐标（线性相关 `r ≈ 0.91`），450ms 后坐标轴与网格淡入，900ms 后拟合斜线沿 `pathLength="1"` 画出。
4. **残差直方与离群圈**：按标准化残差 `z = (y - ŷ) / σ` 分入 `[-3σ, +3σ]` 共 12 箱（每箱 `0.5σ`，`±2σ` 恰落在箱界），箱内按类别自下而上堆叠；1100ms 后 `|z| ≥ 2` 的 3 个离群点外圈虚线环弹出。

**防打断与无障碍**：
- 点顶部步骤圆点或调用 `goTo(i)` 会平滑滚向目标章并加短时滚动锁，避免中途触发中间章闪烁；键盘支持滚动区原生滚动及步骤条方向键 / `Home` / `End` 切章。
- 减弱动效（`prefers-reduced-motion` 或 `reduced-motion` 属性）关闭位置过渡、漂移与平滑滚动，直接瞬切到位。
- 隐藏的 48 行语义 `<table>` 与 `aria-live="polite"` 保证读屏可完整读取样本与章节结论。

## 用法

```html
<script type="module" src="./component/dp-scrollytelling-chart.js"></script>
<dp-scrollytelling-chart step="0" lang="zh"></dp-scrollytelling-chart>
```

- 属性：`step`（`0`–`3`）、`lang`（`zh` / `en`）、`height`（像素，≥ 360）、`theme="dark"`、`reduced-motion`。
- 属性/方法：`el.goTo(i)`、`el.next()`、`el.prev()`、`el.stats`、`el.story = { ... }`、`el.points = [{ c, x, y }, ...]`。
- 事件：`dp-step`，`detail` 为 `{ step, id }`。
- 主题变量：完整消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font`。

## 和原版的差距

- 原版长文通常以整页窗口滚动为驱动、配多套插画或 Canvas 粒子；本组件收敛为可独立嵌入任意页面的自包含滚动视口与 48 点 SVG，优先保证嵌入安全、主题换肤与 366px 窄屏可用性。
