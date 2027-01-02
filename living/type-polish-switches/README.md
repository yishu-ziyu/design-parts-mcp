# 排版润色 CSS 开关台（`<dp-type-polish-switches>`）

## 来源与许可

- **来源**：Vibe Design Tips 007 · Type switches（作者 `@Kubai087`，演示地址：https://vibedesign.tips/007-type-switches/）以及 X 收藏讨论（https://x.com/i/status/2116555520274493582）。
- 本零件仅吸收 007 期提炼的中英文排版 CSS 渐进增强清单与避坑原则；交互实验室界面、6 组实时参照标本、动态 CSS 生成器与文案全部原创自写，未复制原站代码或素材。
- 代码随本仓库许可分发。

## 机制拆解（6 项 CSS 排版开关）

1. **标题均衡断行（`text-wrap: balance`）**：作用于 `h1`–`h3` 与短卡片标题，让各行长度尽量接近，避免最后一行只孤零零落下一两个词。
2. **段落防孤字（`text-wrap: pretty`）**：作用于正文段落与列表说明，在不改变整段字距的前提下优化末两行断行，消除行尾孤字。
3. **滚动数字等宽不抖（`font-variant-numeric: tabular-nums`）**：作用于实时计时、价格、指标卡与表格数字列；标本区同时给出实时跳动计时器与 `1,111.11` / `8,888.88` 叠行参考线，无论动态还是静帧都能直观看到小数点与后缀是否晃动。
4. **中西文微距（`text-autospace: normal`）**：在 `:lang(zh)` 作用域内自动于汉字与拉丁字母、数字交界补上约 1/8 全角微距，无需在文案中手敲空格。组件通过 `CSS.supports("text-autospace", "normal")` 实时探测引擎原生能力，并诚实标注「原生生效」或「兼容预览」。
5. **标点挤压与悬挂（`text-spacing-trim: trim-start` + `hanging-punctuation: first allow-end last`）**：消除中文行首 `「` `“` `（` 前半格空白并支持西文开引号悬挂，左侧附虚线对齐标尺直观对照边缘重心；同样基于 `CSS.supports` 诚实标注原生生效状态。
6. **防长串撑破（`overflow-wrap: anywhere` + `min-width: 0`）**：Flex 子项默认最小宽度为内容宽，遇到超长 URL 或令牌会直接冲破父容器。在保留中文避头尾规则的前提下（避免误用 `line-break: anywhere`），用 `min-width: 0` 配 `overflow-wrap: anywhere` 让长串稳妥换行在边界内。

底部代码区根据当前勾选的开关实时拼装精简 CSS，支持一键复制并给出无障碍 `aria-live` 回执。

## 用法

```html
<script type="module" src="component/dp-type-polish-switches.js"></script>
<dp-type-polish-switches preset="all" lang="zh"></dp-type-polish-switches>
```

- **属性**：`preset`（`all` | `off` | `cjk` | `reading`）、`lang`（`zh` | `en`）、`theme="dark"`、`reduced-motion`。
- **方法**：`setAll(boolean)`、`toggle(key)`、`applyPreset(name)`、`getGeneratedCss()`、`replay()`。
- **事件**：`dp-change`（`detail: { enabled, count, css }`）、`dp-copy`（`detail: { css }`）。

## 和原版的差距

- 原版 007 是一套面向全站样式表的 10 条逐项排查指南与演示页；本零件聚焦最立竿见影的 6 条日常高频 CSS 开关，将其浓缩到同屏 2×3（窄屏 1×6）实时对比实验室中，并补上了「全部开启 / 全部关闭」快速对照与按勾选实时生成的 CSS 代码复制面板。
- 对尚未在全部浏览器引擎落地的特性（如部分旧版内核下的 `text-autospace` 或 Chromium 下的 `hanging-punctuation`），标本区在保留真实 CSS 声明的同时提供透明标识的视觉对照预览，输出代码区则始终保持 100% 纯标准渐进增强 CSS。
