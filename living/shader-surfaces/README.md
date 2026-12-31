# 暖色着色器材质（`<dp-shader-surfaces>`）

四种会缓慢流动的背景材质：玻璃拱、暮色地平、点阵波、网点印刷。可放标题或按钮到插槽里。

## 来源与许可

- 原帖：https://x.com/npm_i_shaders/status/2107467668009963819
- 上游仓库：`shader-effects-inc/shaders`（https://github.com/shader-effects-inc/shaders）
- 许可：MIT，2026-12-31 打开仓库 LICENSE 页核对。
- 取用方式：参考发布视频里的画面，着色器为本目录自写；未复制上游源码，未放入视频帧、品牌标识或字体。

上游版权与许可声明全文：

```
MIT License

Copyright (c) 2026 Shader Effects Inc.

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
<script type="module" src="component/dp-shader-surfaces.js"></script>
<dp-shader-surfaces surface="glass" palette="amber" speed="1" intensity="0.8" grain="0.35">
  <h2>你的标题</h2>
</dp-shader-surfaces>
```

| 属性 | 取值 | 默认 |
|---|---|---|
| surface | glass / horizon / dots / print | glass |
| palette | amber / rose / honey / violet / dusk | 按材质选 |
| speed | 0 到 3，0 为静止 | 1 |
| intensity | 0 到 1，高光与形变强度 | 0.8 |
| grain | 0 到 1，颗粒 | 0.35 |
| theme | dark | 浅色 |
| reduced-motion | 有即静止 | 无 |
| fallback | 有即强制显示降级画面 | 无 |

高度用 `--ss-height`（默认 340px），圆角用 `--dp-radius`。插槽文字默认颜色取 `--dp-ink`，放在深浅变化大的区域时请自己核对对比度。

## 降级与省电

原库用 WebGPU；这里改用支持面更广的 WebGL2。拿不到 WebGL2、着色器编译失败或上下文丢失时，显示同色系的静态 CSS 渐变（只保留气氛，不还原形状）。离开视口、标签页隐藏或减弱动效时停止逐帧绘制。渲染像素比上限 1.75。每个实例占一个 WebGL 上下文，一页不宜放很多个。

## 和原版的差距

四种画面是看发布视频后用 WebGL2 自写的近似版，没有复制原库代码：玻璃拱的构图和折射层次、点阵波的形体比原版简单，网点印刷改成了双色套印的起伏纹理，和原版构图不同；原库 200+ 组件、图层混合、光标交互和金属材质未做。

实测范围：本机 Chromium（ego lite）桌面与 366px 宽模拟视口；未在 Safari、Firefox 和真机手机上测。
