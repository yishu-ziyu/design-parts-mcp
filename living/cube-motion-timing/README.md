# 动效时序对照（`<dp-cube-motion-timing>`）

同一组元素左右两栏同时播放：左边是常见默认写法，右边是固定时序；下方时间条画出每个元素的起止。

## 来源与许可

- 灵感来源：https://x.com/dwhitedesign/status/2101105690085593560
- 上游仓库：https://github.com/danielwh2/cube-motion
- 许可：**MIT**，`Copyright (c) 2026 Daniel Belyi`。2026-12-31 打开仓库 LICENSE 页面核对，全文见本目录 `LICENSE`，组件文件头同样保留。
- 参考的源文件：`src/tokens.ts`、`rise.ts`、`leave.ts`、`morph.ts`、`reveal.ts`、`dom.ts`。
- 本库自写：对照界面、时间条、慢放、“常见写法”一栏的数值（300ms、ease、无错开，是为对照假设的，不是任何库的实测值）。
- 未放入：原帖视频帧或截图、作者的立方体标识、字体文件、文案。

## 和原版的差距

- 这不是 cube-motion 库本身的复刻，只把它的数值和四种做法做成可看的对照；需要直接调用请安装上游。
- 上游并不按元素大小或移动距离挑时长，只按动作类型取固定值。“按元素类型和距离自动挑”的说法与源码不符，本件没有另编这套算法。
- 换态只实现了文字逐字版；上游的图形换态（缩到 0.8 加模糊、220ms）未演示，打断时的续接也比上游简单（重新从起点播）。
- 播放中点重放，只有进场会从当前画面接着走；退场先归位，换态和入视从头开始。
- 原视频用线框立方体和大号西文标题做演示，这里换成简单几何图形和系统字体，版式只借了“大动词加右侧卡片”的思路。

## 用法

```html
<script type="module" src="./component/dp-cube-motion-timing.js"></script>
<dp-cube-motion-timing job="rise" from="保存草稿" to="保存成功"></dp-cube-motion-timing>
```

属性：`job`（rise / leave / morph / reveal）、`from`、`to`、`slow`、`theme="dark"`、`reduced-motion`。方法：`play()`。事件：`dp-motion-play`。
