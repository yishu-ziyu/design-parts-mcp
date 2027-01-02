# 单据免复制取数（`<dp-doc-data-extract>`）

## 来源与许可

- 灵感来源：X 收藏公开演示（https://x.com/i/status/2131294185693335693，PDF 转数据的免复制取数交互）。
- 许可与原创声明：零依赖纯原生 Web Component 原创实现，未复制任何外部源码、字体或演示素材。

## 机制拆解

1. **左纸右表双栏工作台**：左栏用纯 HTML/CSS 构建拟真电子单据纸面（支持「采购结算单」与「季度能耗单」两套内置样本，亦可通过 `document` 属性注入自定义单据），识别出编号、日期、明细项、税率与总额 6 个可交互高亮块；右栏对应 6 行结构化字段表。
2. **三种自然取数手势**：
   - **点击直飞**：点击左栏任意高亮数据块，数据芯片从源区域中心出发，沿自适应拱高二次贝塞尔弧线（410ms `easeOutCubic`，伴轻微切线倾角）飞入右栏目标单元格，落地同时触发行微光脉冲并自动完成格式规范化（如 `2027 年 4 月 18 日` → `2027-04-18`、`人民币 48,600.00 元` → `¥48,600.00`）。
   - **芯片拖拽**：按住左栏任意高亮块拖动，实时浮现跟随芯片与动态溯源拉线，并点亮右栏目标接收格，拖入右侧松手即吸附落位；按 `Esc` 或在左栏松手可取消。
   - **框选批量取数**：在左栏纸面空白处按住鼠标拖出选框，命中的多个高亮块实时亮起，松手后按 65ms 错峰连续发射数据芯片。
3. **一键智能全提与扫描光束**：点击顶栏「一键智能全提」，纸面自上而下扫过一道 680ms 光学扫描带，所有未提取字段按 78ms 错峰依次飞入表格。
4. **双向溯源连线**：悬停、聚焦或点击左右任意一端字段，都会同步高亮另一端，并在 SVG 覆盖层绘制带柔光底边与流动虚线的三次贝塞尔溯源曲线；`ResizeObserver` 会在视口缩放时实时重算路径，在 `≤619px` 移动端上下叠排时自动切为纵向曲线。
5. **生命周期与无障碍**：`connectedCallback` / `disconnectedCallback` 使用 `AbortController`、`ResizeObserver` 与独立 rAF/Timer 集合管理，卸载重挂零重复监听、零残留定时器；左右字段均为非嵌套原生 `<button>`，支持键盘导航与 `aria-live="polite"` 进度播报。

## 用法

```html
<script type="module" src="./component/dp-doc-data-extract.js"></script>
<dp-doc-data-extract preset="invoice"></dp-doc-data-extract>
```

- **属性**：`preset`（`invoice` | `report`）、`theme="dark"`、`reduced-motion`
- **属性与方法**：`el.document = { fileName, issuer, docTitle, metaLines, lineHeader, lineSubtotals, fields }`、`el.extracted`、`el.extractField(key)`、`el.extractAll()`、`el.clearField(key)`、`el.reset()`
- **自定义事件**：`dp-extract`、`dp-extract-all`、`dp-clear-field`、`dp-reset`、`dp-focus-source`
- **主题令牌**：消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font`

## 和原演示的取舍

- 原演示侧重真实 PDF 渲染引擎与自由多列电子表格；本零件聚焦「免复制取数 + 飞入轨迹 + 双向溯源」核心交互机制，零外部 PDF/Canvas 依赖即可直接嵌入业务审核与录入界面。
- 窄屏（366px 移动端）自动转为上下叠排并保持纵向滚动原生流畅，鼠标框选仅对非触屏指针启用，避免与页面滚动冲突。
