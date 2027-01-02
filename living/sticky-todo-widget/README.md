# 桌面便签待办卡（`<dp-sticky-todo-widget>`）

## 来源与实现说明

- 参考灵感：https://x.com/i/status/2132407750840004667（Memoro 桌面便签小组件与照片贴纸概念）。
- 许可与原创声明：参考公开概念方向独立设计与实现。全部组件源码、样式、4 枚纯 SVG 裁切白边微翘贴纸插画及示例待办文案均为原创自写，未复制任何第三方代码或图片素材。

## 机制拆解

- **四套纸色与深暗适配**：内置 `yellow`（暖黄）、`blue`（雾蓝）、`green`（淡绿）、`paper`（暖纸）四套配色。浅色态叠加顶部柔和受光与 16px 微粒点纹模拟实体便签纸；`theme="dark"` 下自动转为低饱和暗色纸基并守住正文高对比度；`paper` 暖纸模式与底栏托盘、计数器、强调色、边框、圆角及字体均真实消费 `--dp-*` 主题令牌。
- **双尺寸平滑切换**：支持 `medium`（中号，最大 376px）与 `small`（小号，最大 268px）两种小组件形态，窄屏（366px）自动缩至容器宽且贴纸安全区内缩，确保双视口零横向溢出。
- **微翘裁切贴纸角**：右上角纯 SVG 白边贴纸静止倾斜 7° 并带右下角微翘折角，指针悬停时（包裹在 `@media (hover: hover) and (pointer: fine)` 中）轻抬至 11° 且折角微掀，点击或键盘回车后弹跳轮换 4 款贴纸（晴日 / 手冲杯 / 胶片机 / 纸飞机）。
- **待办交互闭环**：
  - 原地勾选：对勾路径 220ms 绘出，待办文案以 `background-size` 从左向右平滑划出删除线，同时同步顶部进度数字与细进度条。
  - 回车新增：底部输入条按回车（自动跳过输入法合成态）或点击 `+` 按钮立即新增一条待办并轻弹入场。
  - 单条删除与空态恢复：点击单条 `×` 按钮右移淡出删除；全部清空后显示空状态与「恢复示例待办」快捷入口。
- **生命周期与安全**：通过 `AbortController` 管理事件监听，`disconnectedCallback` 中完整中止监听、清理所有定时器与 rAF 并归零，重挂后零重复绑定；所有外部属性查表使用 `Object.hasOwn`，用户输入仅经由 `textContent` 渲染。

## 用法

```html
<script type="module" src="./component/dp-sticky-todo-widget.js"></script>

<dp-sticky-todo-widget
  paper="yellow"
  size="medium"
  sticker="sun"
  title="今日便签"
  subtitle="桌面待办"
></dp-sticky-todo-widget>
```

- **属性**：`paper`（`yellow` | `blue` | `green` | `paper`）、`size`（`small` | `medium`）、`sticker`（`sun` | `coffee` | `camera` | `plane` | `none`）、`title`、`subtitle`、`theme="dark"`、`reduced-motion`、`hide-controls`。
- **方法与属性接口**：`el.items`（读写待办数组 `{ id, text, done }[]`）、`el.addItem(text)`、`el.toggleItem(id)`、`el.removeItem(id)`、`el.setPaper(paper)`、`el.setSize(size)`、`el.cycleSticker()`、`el.resetDemo()`。
- **事件**：`dp-add`、`dp-toggle`、`dp-delete`、`dp-paper`、`dp-size`、`dp-sticker`、`dp-change`。

## 和原版概念的差距

- 原版偏 iOS 桌面系统级照片抠图贴纸（支持从相册导入位图贴纸）；本组件保持单文件零依赖，改用 4 款内置纯 SVG 裁切白边贴纸并保留右上角微翘折角与点击换款触感。
- 原版不内置网页换肤底栏；本组件默认在便签下方提供纸色与尺寸切换托盘以便直接试用，嵌入业务页面时可加 `hide-controls` 隐藏底栏并由外部状态驱动。
