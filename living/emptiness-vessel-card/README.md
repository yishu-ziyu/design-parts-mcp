# 空之容器留白推演卡（`<dp-emptiness-vessel-card>`）

## 来源与哲学背景

- 灵感来源：原研哉（Kenya Hara）在《设计中的设计》与《白》中提出的「空（Emptiness）」法则——「留白不是省掉，是给人留位置；简是减少元素，空是造一个能装想象的容器」。
- 许可与实现：100% 原创零依赖原生 Web Component，未复制任何外部源码、图片或商业文案。

## 机制拆解

1. **同一主题海报三态连续变形（`0 → 50 → 100`）**：
   - **① 填满（`0`）**：促销条、多枚标签徽章、网格噪底、四角装饰框与密集规格卡同时争抢权重，有效留白压缩至 `24%`，视线在 7 处弱焦点间散射。
   - **② 极简（`50`）**：外围装饰全部退场，仅剩死板居中的大字标题、短分割线与素框按钮。留白虽升至 `62%`，却因缺乏空间张力与视线动线而显得干瘪冷淡。
   - **③ 空之容器（`100`）**：在画布 `66%` 高度拉出一条精准 `1px` 地平线，于黄金偏心位（`64%`）放置单枚 `7px` 微锚点与双层极淡同心呼吸环；标题与展讯退守地平线下方舒展字距，上方 `78%` 呼吸留白瞬间转化为具有空间纵深与凝视牵引的容器。
2. **实时留白占比与视线热区模拟层**：
   - 打开「视线热区」开关后，SVG 叠加层同步绘制当前最大连续留白框线、视线跳视路径（虚线轨迹）与焦点热区光斑，随滑块连续重塑。
3. **字距呼吸调节（`0.00em` – `0.40em`）**：
   - 支持在任意版面状态下独立微调标题与角标字距，并实时联动更新有效留白占比读数；切换预设时平滑插值（`380ms` cubic ease-out）回到该哲学的典型字距。
4. **完整主题换肤与生命周期清理**：
   - 真实消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font` 八枚设计令牌；内置 `theme="dark"` 深色适配、`reduced-motion` 减弱动效与 `AbortController` 重挂防重复绑定。

## 用法

```html
<script type="module" src="./component/dp-emptiness-vessel-card.js"></script>
<dp-emptiness-vessel-card mode="vessel" overlay="off"></dp-emptiness-vessel-card>
```

- **属性**：`mode`（`filled` / `minimal` / `vessel`）、`value`（`0`–`100`）、`overlay`（`on` / `off`）、`tracking`（`0`–`0.4`）、`theme`（`light` / `dark`）、`reduced-motion`。
- **方法**：`setMode(mode)`、`setValue(v)`、`setOverlay(bool)`、`setTracking(em)`、`replay()`。
- **事件**：`dp-change`，`detail` 包含 `{ value, mode, whitespaceRatio, tracking, overlay }`。
