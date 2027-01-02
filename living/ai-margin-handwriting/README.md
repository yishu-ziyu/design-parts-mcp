# 页边手写批注（`<dp-ai-margin-handwriting>`）

## 来源与许可

- 灵感来源：收藏的交互概念「AI 像人一样在手写笔记本页边写批注」（无公开代码，无许可声明）。
- 实现方式：仅取「笔记本纸面 + 逐笔手绘下划线与弯箭头 + 页边批注」的交互机制，组件源码、SVG 路径生成算法、呼吸动效、纸面排版与中英文示例正文全部原创独立编写。

## 机制拆解

- **状态机**：未批注（高亮底色思考句）→ 点击或划选句子 → 落笔中（逐行波浪下划线 → 弯箭头 → 箭头头 → 页边逐字书写）→ 写完轻微呼吸 → 追问书写（接弯折小箭头写出新批注）→ 再点同一句擦掉，或一键收起批注进入只读原文态（再展开时重画一遍）。
- **逐笔绘制原理**：所有下划线、弯箭头与小箭头的 `<path>` 都设 `pathLength="1"` 与 `stroke-dasharray: 1 2`，通过将 `stroke-dashoffset` 从 `1.1` 过渡到 `0` 实现不依赖真实像素长度的统一时间表；延迟与时长写入独立变量 `--d` / `--t`，避免切换墨水时 `stroke` 颜色过渡被画笔延迟卡住。
- **行格与箭头避让**：横线纸与方格纸共用 `32px` 行格，标题、正文行高、页边批注行高与窄屏贴纸槽高度均按 `32px` 对齐；多行高亮句优先从最靠右的行尾起笔引出弯箭头，避免斜切正文；页边批注按句首行落位并向下避让，互不重叠。
- **响应式折入**：组件宽度 `>= 600px` 为双栏页边布局；`< 600px` 时页边自动隐藏，批注折入对应段落下方带纸胶带效果的行间贴纸槽，并配合贴纸入场小箭头指示来源。
- **三种墨水与主题换肤**：钢笔蓝（细实）、批阅朱红（略粗醒目）、铅笔灰（偏细轻透），切换时颜色、线宽与透明度同步过渡；全部表面、文字、线条、圆角与字体消费 `--dp-*` 主题令牌并适配 `theme="dark"` 与 `reduced-motion`。

## 用法

```html
<script type="module" src="./component/dp-ai-margin-handwriting.js"></script>
<dp-ai-margin-handwriting ink="blue" paper="ruled" lang="zh" open="0"></dp-ai-margin-handwriting>
```

- **属性**：`ink`（`blue` / `red` / `pencil`）、`paper`（`ruled` / `grid` / `plain`）、`lang`（`zh` / `en`）、`open`（初始展开句索引，如 `"0"` 或 `"0,1"`）、`folded`（布尔，收起批注只读原文）、`theme="dark"`、`reduced-motion`。
- **方法与数据**：`el.data = { title, foot, paras }` 替换自定义正文与批注；`reveal(idxOrId)`、`hide(idxOrId)`、`askFollowUp()`、`fold(bool)`、`reset()`。
- **事件**：`dp-annotate`（`detail: { id, kind: "note" | "follow", text }`）、`dp-ink-change`（`detail: { ink }`）、`dp-fold`（`detail: { folded }`）。

## 已知边界与克制取舍

- 未引入第三方手写字体文件，依赖本机系统手写/楷体回退栈以保持单文件零依赖；若宿主提供手写字体，可通过 `--dp-font` 或外层样式补充。
- 面向轻量阅读批注与追问场景；同一段落若需大量多人讨论线程，更适合使用正式评论列表组件。
