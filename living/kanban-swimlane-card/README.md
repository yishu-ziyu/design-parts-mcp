# 轻量看板泳道卡（`<dp-kanban-swimlane-card>`）

## 来源与许可

- 来源参考：X 收藏 `https://x.com/i/status/2095628583326589298`（BoardUI 轻量精致看板组件概念）。
- 许可与原创声明：无公开移植源码，全部 Web Component 实现、拖拽占位算法、WIP 超限琥珀脉冲提示、单列折叠窄条、键盘抓取移动与窄屏切换均为原创独立编写，未复用任何外部代码或素材。

## 机制拆解

1. **三列泳道与落点占位拖拽**：
   - 使用 Pointer Events（阈值 5px）驱动跨列拖拽，避免原生 HTML5 Drag 幽灵图失真；拖动中浮起微倾 `1.4°` 悬浮卡，目标列按各卡垂直中线实时计算落点索引并插入等高虚线占位框。
   - 若拖向「进行中」列且松手后将超过 `wip-limit`，占位框会提前切换为琥珀色提示 `松手超 WIP 上限`，松手后卡片以 210ms `scale(0.96) → scale(1)` 柔和落位。
2. **WIP 上限温和琥珀脉冲预警**：
   - 默认对「进行中」施加 `WIP ≤ 2` 约束（可通过 `wip-limit` 属性调为 1–9）；一旦超限，列头切换琥珀底色并开启 2.2s 温和脉冲描边，同时以 `grid-template-rows: 0fr → 1fr` 平滑展开阻塞风险提示条；减弱动效模式下停用脉冲并保留清晰静态警示色。
3. **单列一键折叠成竖向窄条**：
   - 宽屏下每列列头均带折叠按钮，点击后平滑收窄至 `46px` 竖向窄条（`writing-mode: vertical-rl` 显示直立列标题与底部计数，且仍允许直接拖入卡片投放）；系统自动保护至少保留一列展开，折叠列内部容器设置 `inert` 与 `aria-hidden="true"`。
4. **完整键盘抓取与跨列移动**：
   - 卡片可 Tab 聚焦；按 `Space` 或 `Enter` 进入抓取态后，`↑`/`↓` 调整同列顺序，`←`/`→` 跨列移动（若目标列已折叠则自动展开），再次 `Space`/`Enter` 放下，`Esc` 取消并退回原位，全程通过 `aria-live="polite"` 播报。
5. **366px 窄屏平滑切换零溢出**：
   - 通过容器查询 `@container dp-board (max-width: 580px)` 自动切为顶部三列滑动分段标签栏 + 单列视图，切列按方向平滑淡滑入场，支持拖到顶部标签跨列投放及卡片右上快捷左右移列按钮。

## 用法

```html
<script type="module" src="./component/dp-kanban-swimlane-card.js"></script>
<dp-kanban-swimlane-card
  title="版本迭代看板"
  wip-limit="2"
  density="comfortable"
></dp-kanban-swimlane-card>
```

- 属性：`title`、`wip-limit`（1–9，默认 2）、`density`（`comfortable` | `compact`）、`active-column`（`todo` | `doing` | `done`）、`theme="dark"`、`reduced-motion`。
- 方法与属性：`cards`（读写任务数组）、`moveCard(cardId, targetCol, targetIndex)`、`toggleCollapse(colId)`、`setActiveColumn(colId)`、`resetDemo()`。
- 事件：`dp-move`、`dp-collapse`、`dp-wip-change`。

## 和原版的差距

- 原参考为设计概念展示，本组件补充了可运行的指针落点占位引擎、WIP 超限前瞻提示、折叠窄条投放、完整键盘抓取移动协议、深浅主题与外部 `--dp-*` 令牌换肤支持。
