# 通话脉冲时间线（`<dp-call-timeline-viz>`）

## 来源与许可说明

- 视觉灵感来源：https://x.com/i/status/2131204986101276855（公开分享的通话记录可视化时间线概念，无公开源码与许可声明）。
- 实现方式：零依赖原创实现为原生 Web Component（`<dp-call-timeline-viz>`），未复制任何外部源码、素材或原始数据。内置示例数据均使用通用团队/通道代号（研发组、产品评审、客户支持、设计同步等）。

## 机制拆解

1. **双编码脉冲节奏条（日视图）**：
   - 将 `08:00–22:00`（840 分钟）映射为连续横向时间轴。
   - 柱高采用 `18% + √(duration / maxDuration) × 76%` 平方根映射，避免 40 分钟长通话把 5 分钟短通话压成难以辨识的细点；柱宽同步在 `6px–26px` 之间按时长比例延展，并叠加细腻竖向纹理强化声学脉冲质感。
2. **形态与色阶双重区分（无色盲歧义）**：
   - **呼入（incoming）**：使用主题强调色 `var(--dp-accent)` 实心脉冲条。
   - **呼出（outgoing）**：使用克制墨色阶配合顶部 2.5px 实心端帽。
   - **未接（missed）**：使用虚线镂空脉冲框配合顶部 5px 警示圆点，高度按响铃秒数微调。
   - **视频通话（video）**：在脉冲顶端叠加 4px 镂空菱形徽记，一眼区别于纯语音通话。
3. **定高顶栏平稳读数**：
   - 桌面下读数条固定最小高度 `50px` 并全程启用 `tabular-nums`，在汇总态与单条节点悬停/聚焦/锁定态间平稳切换对象代号、媒体类型、时长与起止时段，绝不引发布局跳动。
4. **保留上下文的筛选与周热力钻取**：
   - 在「全部 / 呼入 / 呼出 / 未接」间筛选时，未命中节点不直接消失，而是收缩为 `6px` 高的低透明度幽灵刻度，保留整日时间锚点。
   - 切至「周热力」后以 `7 天 × 14 小时` 矩阵呈现整周通话密度，若某小时包含未接通话则在右上角点亮提示点；点击任意热力格或星期标题可直接钻取回该日脉冲视图并锁定对应通话。

## 用法

```html
<script type="module" src="./component/dp-call-timeline-viz.js"></script>
<dp-call-timeline-viz view="day" filter="all" day="3"></dp-call-timeline-viz>
```

- **属性**：`view`（`day` / `week`）、`filter`（`all` / `incoming` / `outgoing` / `missed`）、`day`（`0`–`6`）、`title`、`theme="dark"`、`reduced-motion`。
- **数据注入**：通过 `el.records = [{ id, day, start: "10:25", duration: 24, type: "incoming", media: "video", contact: "产品评审" }]` 传入自定义通话记录；未接项可传 `type: "missed", duration: 0, ring: 22`。
- **方法**：`setView(v)`、`setFilter(f)`、`selectDay(d)`、`focusCall(id)`、`clearPin()`。
- **事件**：`dp-select`、`dp-filter-change`、`dp-view-change`。

## 和原版概念的扩展与差异

- 补齐了完整键盘无障碍路径（roving tabindex、方向键遍历、Enter 锁定、Escape 取消）与读屏 `aria-live` 播报。
- 增加了「周热力」7×14 矩阵与点击钻取联动，以及筛选时的幽灵刻度上下文保留机制。
- 全面接入 `--dp-*` 设计令牌（`surface`、`surface-subtle`、`ink`、`muted`、`accent`、`line`、`radius`、`font`），支持深浅双主题、陌生主题换肤与 366px 移动视口自适应。
