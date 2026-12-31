# 编辑风图示零件（`<dp-diagram>`）

一个零依赖的原生 Web Component，数据进、SVG 出，带四种版式：流程图、架构图、时间线、象限图。

## 来源与许可

- 原帖：https://x.com/midudev/status/2087557291499196528 （只用来看画面，截图和帖子文字不在本目录）
- 上游仓库：`cathrynlavery/diagram-design`（https://github.com/cathrynlavery/diagram-design）
- 参考文件：`skills/diagram-design/assets/example-{flowchart,architecture,timeline,quadrant}.html`、`references/style-guide.md`
- 版权与许可：`Copyright (c) 2025 Cathryn Lavery` · **MIT**（全文见本目录 `LICENSE` 和组件文件头）
- 核验：2026-12-31 打开上游 `LICENSE`，提交 `faa9d4f`
- 上游的图标库和字体没有拿进来。示例文字是本库自写的。

## 用法

```html
<script type="module" src="./dp-diagram.js"></script>
<dp-diagram type="flowchart">
  <script type="application/json">
    {"title":"要不要做","nodes":[
      {"id":"a","kind":"start","x":500,"y":48,"title":"开始"},
      {"id":"b","kind":"step","x":500,"y":140,"title":"做一次","focal":true}],
     "edges":[{"from":"a","to":"b","tone":"primary"}]}
  </script>
</dp-diagram>
```

也可以用脚本赋值：`element.data = {...}`。坐标 1 单位就是屏幕 1px，画布按内容自动裁边居中：字号固定（节点名 14px，其余 12px），不会跟着容器缩小。

| 类型 | 主要字段 |
|---|---|
| 通用 | `eyebrow`、`title`、`note`、`description`、`legendNames` |
| `flowchart` | `nodes: {id, kind: start/step/decision/end, x, y, title, sub?, focal?, w?, h?}`，`x y` 是中心点 |
| `architecture` | `nodes: {id, x, y, title, sub?, tag?, no?, role: backend/store/cloud/external, focal?, w?, h?}` |
| 两者的窄屏位置 | 每个节点加 `narrow: {x, y, w?, h?}`，按约 310 宽来排；容器放不下宽版时整张换成这一套 |
| 两者的连线 | `edges: {from, to, label?, tone: flow/primary/link, dashed?, via: "v"?}` |
| `timeline` | `events: {date: "2026-04", title, sub?, major?, when?}`，按日期自动排位 |
| `quadrant` | `x: [低, 高]`、`y: [低, 高]`、`quadrants: [左上, 右上, 左下, 右下]`、`focus`、`points: {label, x: 0..1, y: 0..1, focal?}` |

属性：`theme="dark"`、`plain`（去掉点阵底）、`no-legend`、`reduced-motion`。事件：点节点或按回车发出 `dp-select`。方法：`replay()`。

主题变量：`--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-link`、`--dp-line`、`--dp-radius`、`--dp-font`、`--dp-font-serif`、`--dp-font-mono`、`--dp-diagram-min`（图的最小宽度，默认不设；想让图更大、宁可横向滚动时用）。

## 和原版的差距

- 上游有二十多种版式，这里只做了四种。
- 字体没有打包：标题优先用本机的 Instrument Serif，没有就退到系统衬线体；中文是系统字体，气质比原版的拉丁字母略重。
- 流程图和架构图的节点位置仍要自己给坐标；连线只做直线和一到两次直角拐弯，不会绕开节点，节点很多时要手动调位置。
- 时间线只做简单防撞；象限图的点名会自己避开轴线、象限名和别的点，但事件或点太密时文字仍可能重叠。
- 悬停高亮和进场动效是本库加的，原版是静态图。
- 容器窄于 520px 时，时间线改竖排、象限图收窄。流程图和架构图放不下时换成 `narrow` 那套位置；没给 `narrow` 就横向滚动，初始停在画面中间，字不缩小。
