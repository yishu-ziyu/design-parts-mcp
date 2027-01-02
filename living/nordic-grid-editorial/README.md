# 北欧发丝网格规格陈列板（`<dp-nordic-grid-editorial>`）

## 来源与许可

- **设计参考**：X 收藏 209（https://x.com/i/status/2090831063845380516）北欧极简设计规范与建筑编辑风版式展示。
- 本零件的 4 组北欧工业设计规格条目（桦木折光壁灯、岩灰吸音格栅、原橡折叠长凳、铸铝桌面时钟）、正交技术剖面 SVG 线图、一键改造前后对照机制与零依赖 Web Component 源码均为原创自写，随本仓库许可分发。

## 机制拆解

1. **零阴影发丝网格体系**：取消全部卡片投影与浮空留白，依靠贯穿全宽的 `1px` 发丝线（`--dp-line`）、亚麻暖白基底（`--dp-surface`）、桦木浅灰次表面（`--dp-surface-subtle`）与等宽两位序号（`01`–`04`）构建建筑年鉴式秩序感。
2. **精密网格手风琴展开**：每行使用固定比例列宽（`56px / 1.35fr / 0.95fr / 1fr / 36px`），展开区域用 `grid-template-rows: 0fr → 1fr` 配 `340ms cubic-bezier(0.22, 1, 0.36, 1)` 平稳推开正交技术剖面线图、材质色票与对齐参数表，避免固定 `max-height` 造成的时序拖尾。
3. **一键前后改造对照（`nordic` vs `shadowed`）**：在同一组 4 条真实数据上实时切换「北欧发丝网格」与「常见圆角阴影堆叠卡」，同步更新底部四格诊断条，直观暴露三层投影、断层间距与框套框带来的视觉噪点。
4. **12 列网格参考标尺**：顶栏支持一键叠加 `01`–`12` 建筑参考虚线轨，直观校验列宽对齐与留白节奏；窄屏（`<= 640px`）通过容器查询自动收拢为三列头部 + 单列剖面/参数堆叠，366px 视口零横向溢出。
5. **完整主题穿透与无障碍**：完整消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font` 八项语义令牌；支持深浅双主题、`↑/↓/j/k/Home/End/1–4` 键盘导航、`aria-expanded`/`aria-pressed`/`aria-live` 读屏播报与 `reduced-motion` 减弱动效。

## 用法

```html
<script type="module" src="component/dp-nordic-grid-editorial.js"></script>
<dp-nordic-grid-editorial mode="nordic" active="0" lang="zh"></dp-nordic-grid-editorial>
```

- **属性**：`mode`（`nordic` | `shadowed`）、`active`（`0`–`3`）、`grid`（`true` | `false`）、`lang`（`zh` | `en`）、`theme="dark"`、`reduced-motion`。
- **方法**：`select(index)`、`setMode(mode)`、`toggleGrid(force?)`、`replay()`。
- **事件**：`dp-select`（`detail: { index, id, code }`）、`dp-mode`（`detail: { mode }`）。

## 和参考灵感的差异

- 参考帖子以静态规范图与版式切图展示北欧极简设计原则；本零件将其落地为可直接嵌入项目的原生可交互 Web Component，补齐了键盘导航、平滑网格展开、纯 SVG 正交技术剖面、双语切换、陌生主题令牌换肤以及同一份数据上的「阴影堆叠卡 vs 北欧发丝网格」实时改造对比。
