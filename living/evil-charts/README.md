# 发光图表卡（`<dp-glow-chart>`）

## 来源与许可

- 原帖：https://x.com/neropursue/status/2104452032530612371（只读看过演示视频，仓库里不含任何截图或视频帧）
- 上游仓库：https://github.com/legions-developer/evilcharts（commit `4c2dd7c`，2026-12-31 打开 LICENSE 核实为 MIT）
- 参考源文件：`src/registry/charts/echarts-line-chart.tsx`、`src/registry/blocks/echarts/b-payouts-echarts-line-chart.tsx`、`src/registry/blocks/echarts/b-latency-echarts-area-chart.tsx`
- 演示数据是本库自编的，没有沿用原作数据与文案；没有使用原作 Logo 和品牌名。

## 用法

```html
<script type="module" src="./component/dp-glow-chart.js"></script>
<dp-glow-chart type="line" heading="回款走势" data='{"labels":[...],"series":[{"label":"回款","values":[...],"colors":["#f97316","#ec4899"]}]}'></dp-glow-chart>
```

属性：`type`（line / area）、`data`（JSON：labels、series，可选 stats、rows；series 可带 colors 与 dark）、`heading`、`unit`、`axis-label`（仅面积版）、`glow="off"`、`theme="dark"`、`reduced-motion`。也可直接给 `element.data` 赋对象。

## 和原版的差距

- 原版基于 React 加 ECharts（画布），这里是零依赖 SVG。光晕用高斯模糊代替画布阴影，散开的形状和浓淡接近但不逐像素一致；曲线用单调三次插值，弯度略有不同。
- 只做了两种：发光折线卡、分层面积卡。原作的柱状、组合、雷达、饼图、环形、桑基、热力图都没做。
- 没做缩略刷选条、加载闪光、虚线流动、预测虚线尾段、悬停揭示。
- 原作面积版的图例色块和线条颜色不是同一组，这里统一成线条颜色。
- 和本库 `trend-chart` 的分工：那个偏朴素的周期对比分析，这个偏展示质感。

## 版权声明

```
MIT License
Copyright (c) 2026 Gurbinder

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
