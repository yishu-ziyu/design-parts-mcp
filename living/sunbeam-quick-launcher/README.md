# Sunbeam 极速动作启动器（`<dp-sunbeam-quick-launcher>`）

## 来源与许可

- 交互灵感参考 X 收藏 `https://x.com/i/status/2116924604656836776`（Sunbeam 明亮轻快的高效动作启动器）。
- 无复制任何第三方源码或素材；全部行内参数胶囊槽状态机、联动筛选逻辑、图标与原生 Web Component 代码均为零依赖原创实现。

## 机制拆解

1. **搜索框原地变形为行内句式**：在命令列表中按回车或 `⌘1–5` 选中带参数的动作（如 `部署 [环境] 到 [区域]`、`筛选 [状态] 任务，按 [排序] 排序`）后，顶部搜索框直接原地切换为自然句式并长出参数胶囊槽，无需弹窗打断。
2. **槽位间 Tab 飞跳与实时收窄**：当前激活槽位自带高亮描边、柔光焦点环与内联筛选输入框；按 `Tab` / `Shift+Tab` 在槽位间循环飞跳（240ms 微弹聚焦），键入关键词实时过滤下方候选并高亮命中词；无预设匹配时支持回车填入自定义参数。
3. **上下游参数联动**：更改上游槽位（如把环境从「生产集群」切到「开发沙箱」）后，下游区域候选的集群状态与延迟说明同步更新。
4. **底栏结构化执行回执卡**：所有槽位就绪后按回车（或点击「执行」）即刻触发 `dp-execute`，顶部 Sunbeam 光丝脉冲一下，面板底栏展开结构化执行回执卡（展示任务编号、毫秒耗时、时间戳与高亮参数标签），支持一键「改参数」带回原值继续微调，或「再跑一次」。
5. **键盘闭环**：空输入时按 `Backspace` 先清空当前槽位、再退回上一槽位、首个槽位再按退回全部动作列表；`Esc` 逐级清空筛选或返回列表；兼容中文输入法 `compositionstart/end` 不误提交。

## 用法

```html
<script type="module" src="./component/dp-sunbeam-quick-launcher.js"></script>
<dp-sunbeam-quick-launcher preset="deploy" density="comfortable" lang="zh"></dp-sunbeam-quick-launcher>
```

- **属性**：`preset`（`deploy` / `filter` / `scale` / `schedule` / `release` / `browse`）、`density`（`comfortable` / `compact`）、`lang`（`zh` / `en`）、`theme="dark"`、`reduced-motion`。
- **方法**：`openAction(actionId, initialValues?)`、`focusSlot(index)`、`execute()`、`reset()`。
- **事件**：`dp-open-action`、`dp-slot-change`、`dp-execute`、`dp-reset`。
- **主题令牌**：消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font`。

## 与原感的差异

- 原参考为桌面端全局呼出面板，本零件抽离为嵌入式独立组件，默认以 `deploy` 填空态起手方便在舞台页直接体验行内胶囊槽与 Tab 飞跳，随时按 `Esc` 或点「全部动作」切回完整命令浏览态。
- 执行动作为前端可观测的模拟回执（派发 `dp-execute` 事件由宿主接管真实接口）。
