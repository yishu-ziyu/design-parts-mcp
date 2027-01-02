# 联网搜索胶囊（`<dp-web-search-pill>`）

## 来源与实现说明

- 灵感来源：https://www.aicss.dev/components/web-search 展示的「AI 联网搜索」组件思路（回答顶部先呈现多阶段检索状态，完成后收拢成可展开来源的紧凑胶囊）。
- 原创实现：只参考上述交互方向，全部站点徽标、动效参数、版式、状态机与示例文案均为本目录独立编写的零依赖原生 Web Component，未复制任何源码、图形或文案。示例中的域名、文章标题与摘录全部为虚构。

## 机制拆解

**三段流程**：拆解检索词 → 扫描站点 → 收拢成「已读 N 篇来源」紧凑胶囊 → 点击展开来源抽屉。

- **拆解检索词**：小标签按 170ms 间隔逐条浮现（上移 5px + 模糊 2px 淡入）；检索完成后用 `grid-template-rows: 1fr → 0fr` 折起，并保留在抽屉顶部供核对。
- **扫描站点**：胶囊内文字按站点域名逐个换档（旧字 110ms 上移淡出，新字 260ms 自下入场）；右侧 8 枚原创纯 SVG 站点徽标在 4 槽窗口内错峰轮转叠放（步长 14px，新徽标从右 16px、缩放 0.92 滑入，最旧的向左淡出），整枚胶囊带一道 1.9s 的柔和斜扫光。
- **收拢与展开**：完成后通过测量换字前后宽度过渡胶囊，左侧旋转指示器变为对勾并画线，检索词折起。点击胶囊（或按 `Enter` / `空格` / `↓`），来源抽屉按高度平滑展开，卡片以 48ms 错峰浮现，每张带站点徽标、域名、可信度格子与文字标签，以及用 `<mark>` 标出的原文摘录。
- **多轮深搜与无结果**：`mode="deep"` 在第一轮后停顿 260ms、追加第 2 轮检索词再扫一轮，抽屉内按轮次分隔；`mode="none"` 扫描三枚虚线占位徽标后收拢为「未找到相关来源」，抽屉内提示改词建议与「重新检索」按钮。

## 用法

```html
<script type="module" src="./component/dp-web-search-pill.js"></script>
<dp-web-search-pill mode="quick" lang="zh"></dp-web-search-pill>
```

支持属性：`mode`（`quick` / `deep` / `none`）、`lang`（`zh` / `en`）、`speed`（`0.25–4`）、`open`、`manual`、`theme="dark"`、`reduced-motion`。  
自定义数据：通过 JS 属性 `el.queries` 与 `el.sources` 注入；支持方法 `replay()`、`open()`、`close()`、`toggle()`、`reveal(index)`；派发 `dp-phase`、`dp-done`、`dp-toggle` 事件。  
主题换肤：直接消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font`。

## 与灵感参考的差异

- 新增「单轮快搜 / 多轮深搜 / 检索无结果」三种完整状态及两轮追加检索词表现。
- 站点徽标改用 8 枚原创纯 SVG 几何图形与色相派色，零外部图片依赖。
- 补齐可信度三重分级（格子 + 文字标签）、摘录关键词高亮、回答引用角标联动定位（`reveal(index)`）、完整键盘导航与 `reduced-motion` 支持。
