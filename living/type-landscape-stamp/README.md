# 文字构景邮票（`<dp-type-landscape-stamp>`）

近看是词语，远看是山脊、河谷与森林。Canvas 程序生成：明暗底稿决定形状，词语按格子取样上色，再加题头、面值、齿孔、纸纹和放大镜。

## 来源与许可

- 灵感原帖：https://x.com/Xian0063/status/2122612656901439675 （版式与气质的参考；仓库里不含原帖图片）
- 齿孔邮票做法参考：https://github.com/xianxie6/stamp-edge-skill （MIT，2026-12-31 打开其 LICENSE 核实）。上游是 Python/Pillow 图片处理脚本，本组件的 JavaScript 全部自行编写，未复制其源码。
- 未使用：原帖图片、插画、标题文案、品牌字样、商业字体。字体只调用系统里已有的衬线与等宽字体，不内嵌。

上游许可全文：

```
MIT License

Copyright (c) 2026 xianzhang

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

## 用法

```html
<script type="module" src="./dp-type-landscape-stamp.js"></script>
<dp-type-landscape-stamp scene="valley" heading="LOW VALLEY" value="65" issue="2026 / No. 02"></dp-type-landscape-stamp>
```

属性：`scene`（ridge / ascent / valley / meadow / dunes / horizon / forest / ripple）、`heading`、`value`、`issue`、`series`（`|` 换行）、`words`（逗号分隔，建议英文短词）、`mark`（橙色高亮词）、`seed`、`paper`（night / day）、`zoom`（0 关闭放大镜）、`theme`、`reduced-motion`。方法：`replay()`。

## 和原版的差距

- 原图是一版 16 枚，这里只做 8 个风景场景，没有龟背叶、花朵、藤蔓、雨、落叶、种子等植物题材。
- 原图的山体层次和笔触更细腻，这里是几何化的山形，亮暗面过渡较硬。
- 字阵按固定格子排，远看的织物颗粒比原图整齐。
- 衬线字体随系统变化；没有中文词语排版的专门处理。
