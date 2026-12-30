# 逐行遮罩揭示（`<dp-line-mask-reveal>`）

文字按行、词或字从遮罩里升起，换行位置完全照抄浏览器实际排出的结果。和 `text-reveal`（按词柔焦上浮）的区别：这里没有模糊，重点是先读出真实断行再切。

## 来源与许可

- 原帖：https://x.com/edo_lunardi/status/2096176912288678308
- 上游：https://github.com/edoardolunardi/kugiri（演示页 https://edoardolunardi.github.io/kugiri/ ）
- 许可：MIT，`Copyright (c) 2026 Edoardo Lunardi`。2026-12-31 打开仓库 LICENSE 核实。
- 本目录是零依赖重写，没有打包 kugiri 源码。沿用的是它的思路（用 Range 读出浏览器画出的行）和演示页的动效参数。
- 示例文案为本库自写，不含原帖画面、字体或品牌素材。

## 用法

```html
<script type="module" src="./dp-line-mask-reveal.js"></script>
<dp-line-mask-reveal unit="words">标题文字，可以带 <a href="#">链接</a><br>和手动换行</dp-line-mask-reveal>
```

| 属性 / 方法 | 作用 |
| --- | --- |
| `unit` | `lines`（默认）/ `words` / `chars` |
| `duration`、`stagger` | 毫秒；默认 1000，间隔按行 100、按词 30、按字 14 |
| `show-masks` | 保持切开状态并画出遮罩框 |
| `manual` | 不在进入视口时自动播放 |
| `replay()` / `split()` | 重播 / 按当前排版切开并返回行数与最大偏差 |

字号、行高、字距、对齐、`text-wrap`、`hyphens` 直接写在组件标签上。

## 和原版的差距

- kugiri 覆盖首字下沉、浮动绕排、多栏、竖排、从右到左、缩进与 `pre-wrap` 空白、图标与块级内容混排，本件没有做这些。
- 支持的范围：普通段落、`<br>`、均衡换行、跨行链接与强调、中文、自动连字符、两端对齐、居中与右对齐（后两项靠继承，未单独截图）。
- 按字拆分会失去字距微调：实测最大偏差约 2.3 px（36px 以内的示例）。按行、按词在 0.2 px 以内。
- 揭示结束后默认放回原始结构（原版保持切开，由调用方决定何时还原）。所以结束后不能再对单位做退场动画，需要时用 `split()`。
- 只在 Chromium 内核实测过，WebKit、Firefox 和真机未验。

## 上游许可全文

```
MIT License

Copyright (c) 2026 Edoardo Lunardi

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
