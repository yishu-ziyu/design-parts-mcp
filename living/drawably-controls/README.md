# 手绘控件（`<dp-sketch>`）

原生控件背后现画一层钢笔线稿：三帧轮换让线条轻轻抖，悬停换种子重画。零依赖、零图片。

## 来源

- 灵感原帖：https://x.com/dwhitedesign/status/2092954191173955797 （2026-12-31 只读查看）
- 上游仓库：https://github.com/danielwh2/drawably （原帖链接的演示站 drawably-site.vercel.app 页面上指向它）
- 参考源文件：`src/rough.ts`、`src/controls.ts`、`style.css`

## 改造

- 几何算法与数值沿用上游，改写成单文件 Web Component，接入 `--dp-*` 变量和深色主题。
- 抖动从 CSS 帧计数改为全页共用一只时钟换路径（Shadow DOM 里注册不了 `@property`）。
- 新增手绘滑块、开关打开时的淡墨底色；涂鸦按钮底纹调淡、文字加粗。
- 未引入上游字体、标志、站点文案和任何图片。

## 和原版的差距

字体用系统手写体（Chalkboard SE / Hannotate SC）代替原版自带笔迹字体，非苹果设备会退回普通黑体；没做原版的手写大字标志、标签页/提示框/步骤条等组合件和 Chromium 下拉列表的手绘外框（下拉展开仍是系统样式）；折行文字上的划线只画一个框。滑块是本件新增，原版没有。

动效节奏按上游数值实现，页面上实测过线条换帧，没有和原视频逐帧比对。未在真机触屏和读屏软件上试过。

## 上游许可

以下声明适用于衍生代码 `component/dp-sketch.js`：

```
MIT License

Copyright (c) 2026 Daniel Belyi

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
