# 通用控件（essentials）

产品界面里最常缺的八个高频交互组件。每个都是单文件、零依赖的原生 Web Component，支持浅色和深色、键盘操作与减弱动效，写法遵循 `../_stage/README.md` 的 V2 规范。

用本机 HTTP 打开 `index.html` 可以同屏操作全部八个（舞台页用了 ES 模块，`file://` 下跑不了）。

| 锚点 | 组件 | 做什么 |
|---|---|---|
| `#segmented` | `component/dp-segmented.js` | 滑块分段控件：点选或拖动滑块，在 2～5 个互斥选项间切换 |
| `#popover` | `component/dp-popover-menu.js` | 锚定弹出菜单：从触发按钮的角长出，放不下自动翻转 |
| `#palette` | `component/dp-command-palette.js` | 命令面板：模糊筛选、命中高亮、键帽快捷键，⌘K 唤起 |
| `#check` | `component/dp-check-item.js` | 勾选任务项：填框、画勾、划线三步反馈 |
| `#timeline` | `component/dp-day-timeline.js` | 日程时间轴：拖动改时间、拖底边改时长，重叠自动并排 |
| `#compare` | `component/dp-option-compare.js` | 方案对比切换：多个备选原地切换或并排，记下采用哪个 |
| `#detail` | `component/dp-list-detail.js` | 列表推入详情：窄屏推入加拖动返回，宽屏双栏 |
| `#toast` | `component/dp-undo-toast.js` | 撤销提示条：可撤销的操作反馈，支持叠放、甩出和原地更新 |

## 共同约定

- **数据怎么给**：分段、菜单、命令面板、日程轴的条目写成 `<option value="…">` 子元素，这些子元素只当数据读、不直接显示；也可以用同名的 JS 属性（`options`、`items`、`events`）传数组。方案对比、列表详情、勾选项用插槽放真实内容。
- **状态怎么出**：一律是 `dp-` 开头、会冒泡并穿出 Shadow DOM 的自定义事件，如 `dp-change`、`dp-select`、`dp-run`、`dp-move`。
- **怎么换肤**：`theme="dark"` 切深色；手感参数是每个文件开头列出的 `--xxx` 变量，都有同名 HTML 属性。
- **声音**：组件本身不发声。舞台页监听上面的事件，再调用 `../_stage/dp-ui-sounds.js`，接入产品时照这个方式自己决定配不配音。

每个组件的属性、插槽、方法和事件写在对应 `.js` 文件开头的注释里；机制、参数和适用边界在 `part.json`。
