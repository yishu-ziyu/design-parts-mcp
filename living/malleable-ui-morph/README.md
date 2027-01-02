# 可塑意图视图变形（`<dp-malleable-ui-morph>`）

## 来源与许可

- 原创原生设计零件，零外部依赖，未复制任何第三方源码或素材。
- 灵感源自可塑界面（Malleable UI / Generative UI，如 Jelly、Ream 等同类探索）：同一份底层结构化数据不必锁死在单一固定视图里，而是可以随用户一句话意图在多种视图形态间原地连续变形。

## 机制拆解

1. **同一批持久化 DOM 身份**：6 条研发/设计事项在 Shadow DOM 初始化时仅创建一次卡片节点（`<button class="m-card">`），切换视图时绝不销毁重建，仅将节点原地迁入目标视图形态的容器槽位。
2. **可打断的 FLIP 位移缩放**：切换前先对所有卡片调用 `getBoundingClientRect()` 捕获实时屏幕位置（即便正在半空中飞行也能拿准当下视觉位置），随后取消旧动画、应用新布局、测量终点矩形，并用 Web Animations API（`fill: "backwards"` + 20ms 错峰）将每张卡片平滑过渡到新位置与新尺寸；同时将缩放比例钳制在 `[0.38, 2.4]`，防止跨形态剧烈变形时过度挤压。
3. **四种同源视图形态**：
   - **按状态排看板**（`board`）：按「待开始 / 进行中 / 已完成」三列分组。
   - **按截止日排时间轴**（`timeline`）：按截止日期升序排布，带「今日基准」虚线分割与进度条。
   - **按投入产出比排象限**（`quadrant`）：映射至 2×2 矩阵（速赢优先 / 战略攻坚 / 顺手完善 / 延后评估），高亮速赢区。
   - **收成高管三行摘要**（`brief`）：三行精炼汇报结论，6 张卡片原地缩小变形为每行下方的内联身份胶囊，点任意胶囊可继续锁定追踪。
4. **响应式与无障碍**：基于 `@container` 容器查询适配窄屏与 366px 移动视口；支持 `1–4` 数字键与 `←/→/Home/End` 键盘切视图、`aria-live="polite"` 状态播报、深浅双主题、`--dp-*` 外部换肤令牌以及 `prefers-reduced-motion` / `reduced-motion` 减弱动效。

## 用法

```html
<script type="module" src="./component/dp-malleable-ui-morph.js"></script>
<dp-malleable-ui-morph view="board" speed="normal" selected="item-1"></dp-malleable-ui-morph>
```

- **属性**：`view`（`board` | `timeline` | `quadrant` | `brief`）、`speed`（`normal` | `slow` | `snappy`）、`selected`（事项 ID）、`theme="dark"`、`reduced-motion`。
- **方法**：`setView(view)`、`nextView()`、`prevView()`、`selectItem(id)`、`reset()`。
- **事件**：`dp-morph`（`detail: { view, previousView, label, itemCount }`）、`dp-select`（`detail: { id, code, title, view }`）。

## 适用与边界

- 适合 4–12 条核心结构化事项的多视角同屏投影与 AI 意图驱动重排；若记录超过数十条，建议配合分组聚合或改用常规列表/虚拟滚动，避免过多卡片同时执行 FLIP 造成视觉噪点。
