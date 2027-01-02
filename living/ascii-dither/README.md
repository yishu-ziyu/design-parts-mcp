# ASCII 与有序抖色滤镜（`<dp-ascii-dither>`）

## 来源与许可

- **机制参考**：`@Kubai087` 的 Vibe Design Tips #003（https://vibedesign.tips/003-ascii-dither/）
- **实现说明**：仅参考其中的亮度分位归一化、17 级 ASCII 字符阶梯、Bayer 4×4 阈值矩阵、五套色板停点与垂直面纱衰减公式。全部代码、3 张程序化自绘图形样本（球体光影 / 山峦波纹 / 几何海报）、Floyd-Steinberg 蛇形误差扩散与交互面板均由本库原创编写，零外部图片与依赖，随本仓库许可分发。

## 机制拆解

1. **零外部图片程序化底图**：通过离屏 2D Canvas 现绘「球体光影」「山峦波纹」「几何海报」三张高反差样本，兼顾平滑渐变、层叠轮廓与硬边色块三类视觉特征。
2. **统一采样与 256 级色板查找表**：将底图 cover 裁切绘制到长边约 480px 的采样画布；选用非原色色板时，按感知亮度 `0.299R + 0.587G + 0.114B` 通过四停点 LUT 预先重染色。
3. **ASCII 字符画**：抽取约 12,000 个均匀样本求 8% 与 92% 亮度分位点，混合原始亮度与归一化亮度后过 smoothstep 曲线，按 `"  .,:;-=+xX08S#&@"` 选字并在 HSV 空间适度提亮与增饱和。
4. **Bayer 4×4 有序抖色**：按块中心采样并拉高饱和度，结合 `[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]` 阈值矩阵与 1–4 倍矩阵缩放逐通道量化，最后关闭平滑整块放大。
5. **Floyd-Steinberg 蛇形误差扩散**：在像素块网格上按奇偶行交替左右扫描，把每通道量化误差按 `7/16、3/16、5/16、1/16` 乘以可调扩散增益分摊到邻近未处理像素，避免单向条纹。
6. **垂直面纱与独立参数记忆**：ASCII 将渐变面纱垫在底图与字符之间，抖色将面纱覆在像素块之上；三种滤镜各自保存参数，切换时 150ms 交叉淡化。

## 用法

```html
<script type="module" src="component/dp-ascii-dither.js"></script>
<dp-ascii-dither filter="ascii" sample="sphere" palette="original"></dp-ascii-dither>
```

属性：`filter`（`ascii` | `bayer` | `floyd`）、`sample`（`sphere` | `ridge` | `poster`）、`palette`（`original` | `meadow` | `blue` | `amber` | `lavender` | `mono`）、`mask`、`strength`、`size`、`spacing`、`ink-tone`（`shadows` | `highlights`）、`theme="dark"`、`reduced-motion`。

方法：`reset()`、`renderNow()`、`getSettings()`、`setSettings(patch)`。事件：`dp-filter-change`。

## 和原版的差距

- 原版面向外部上传的 `<img>` / `<video>` 元素叠加滤镜；本零件内置 3 张程序化自绘静态样本以实现离线零依赖演示，未内置视频帧循环。
- 在原版 ASCII + Bayer 两种模式之外，新增了蛇形扫描 Floyd-Steinberg 误差扩散模式与「查看原图」一键对照开关。
- 控件面板适配本库 `--dp-*` 语义主题令牌与双视口响应式折叠，在桌面并排、窄屏自动改为上下排布。
