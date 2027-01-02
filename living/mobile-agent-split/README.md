# 移动端 Agent 手势分屏（`<dp-mobile-agent-split>`）

## 来源与许可

- 灵感来源：X 收藏中的移动端 Agent 手势分屏交互探索（`https://x.com/i/status/2125972235009855651`）。
- 许可与原创声明：本目录全部源码、示例文案与交互物理引擎均为零依赖原生自写（MIT），未复制任何第三方代码、截图或素材。

## 机制拆解

1. **三档弹性分屏与双向切换**：
   - 支持上下分屏（`orientation="vertical"`，默认紧凑移动画框）与左右分屏（`orientation="horizontal"`）。
   - 内置三档停靠比例：`0` 任务聚焦（76% / 24%）、`1` 并排协同（50% / 50%）、`2` 对话展开（24% / 76%）。
   - 任一分区占比低于 34% 时自动切入紧凑摘要态（工作区收敛为标题与状态条，助手区保留操作建议条），防止正文截断。

2. **越界橡皮筋 + 速度预测 + 可打断过冲弹簧**：
   - 拖动越过 24% 或 76% 边界时通过双曲阻尼函数渐增阻力，而非硬停撞墙。
   - 松手时统计最近 90ms 采样窗口手速，结合衰减率预测落点；超过 340px/s 的轻甩顺势跨档，并以周期 0.34s、阻尼比 0.74 的欠阻尼弹簧携初速落位。
   - 弹簧回弹中途再次按下把手，立即取消 `requestAnimationFrame` 并通过反阻尼映射无缝交还手指控制。

3. **AI 建议条实时联动与可撤销轻回执**：
   - 点击下方建议条（或在输入框发送短指令）会同时追加对话气泡并实时更新上方预览的对应模块，伴随 950ms 高亮边框反馈。
   - 底部弹出可撤销轻回执条，支持单步回退历史快照，并经 `aria-live="polite"` 同步给读屏软件。

## 用法

```html
<script type="module" src="./component/dp-mobile-agent-split.js"></script>
<dp-mobile-agent-split orientation="vertical" detent="1" scenario="release"></dp-mobile-agent-split>
```

- **属性**：`orientation`（`vertical` / `horizontal`）、`detent`（`0` / `1` / `2`）、`scenario`（`release` / `schedule`）、`theme`（`light` / `dark`）、`reduced-motion`、`handle-label`。
- **方法**：`snapTo(index, velocity)`、`fling(velocity)`、`setOrientation(mode)`、`applySuggestion(id)`、`undoLast()`、`resetDemo()`、`getState()`。
- **事件**：`dp-split-drag`、`dp-detent-change`、`dp-apply`、`dp-undo`、`dp-orientation-change`。
- **主题令牌**：消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font`。

## 与原版概念的差异

- 将概念演示落地为可独立嵌入的零依赖 Web Component，补齐了上下/左右双向切换、键盘 `role="separator"` 全套快捷键、366px 窄屏零溢出自适应、陌生主题变量换肤与可撤销历史栈。
