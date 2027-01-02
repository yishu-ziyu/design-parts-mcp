# 厚边缘液态玻璃透镜（`<dp-glasswork-lens>`）

## 来源与许可

- **上游项目**：[kubai087/glasswork](https://github.com/kubai087/glasswork)（作者 Kubai087，[在线演示](https://www.kubai.design/glasswork/)）
- **代码许可**：MIT License，完整保留于本目录 [LICENSE](LICENSE)（`Copyright (c) 2026 Kubai087`）。
- **素材版权红线说明**：上游 `NOTICE` 明确指出 `media/` 下的 macOS 动态/静态壁纸（Tahoe / Sonoma / Ventura / Monterey / Big Sur）版权归 Apple Inc. 所有，**不受 MIT 许可覆盖且禁止再分发**。本零件未复制任何 Apple 壁纸图片或视频，也未引入外部 Picsum 随机图片或第三方 CDN，全部演示底图改由纯 Canvas 2D 程序化自绘。

## 机制拆解

1. **双态玻璃材质与 9 层高光斜面（`glass.css`）**：
   - 浅色玻璃（clear light）：薄白底（6%–22%）叠加 `2px` 轻模糊、`180%` 饱和度与 `1.06` 提亮，文字用 `mix-blend-mode: multiply` 融入背后色彩。
   - 深色玻璃（smoky dark）：深灰底（16%–38%）叠加 `2px` 轻模糊、`160%` 饱和度与 `0.80` 压暗，文字用 `mix-blend-mode: plus-lighter` 提亮不发脏。
   - 9 层 `box-shadow` 紧贴边缘勾勒左上/右下边缘光、发丝描边、投影与厚板内斜面。
2. **厚边缘折射与三通道色散（`refract.js` & `lens.js`）**：
   - 边缘沿圆角矩形有向距离场（SDF）内法线向内采样背景，弯折强度按 `edge × rim × (1 - depth)^power` 衰减，中心保持平直不糊。
   - 色散系数 `dispersion > 0` 时红通道多弯 `(1 + dispersion)`、蓝通道少弯 `(1 - dispersion)`，形成自然棱边色差。
   - 优先启用跨浏览器一致的 WebGL2 着色器实时渲染，并在不支持 WebGL2 时于 Chromium 自动切到九宫格 SVG `feDisplacementMap` 透镜引擎，其余环境平滑回退纯 CSS 玻璃。
3. **背后亮度采样与 WCAG 4.5:1 保底（`adapt.js`）**：
   - 对每块玻璃下方做 `5×3` 网格采样并剔除最亮 2 点与最暗 2 点，按均值亮度与 `±0.05` 滞回区间自动在浅玻深墨与深玻浅墨间平滑切换，避免在明暗交界抖动。
   - 根据背景纹理跨度与彩度动态提高玻璃底色密度，并用 16 步二分法计算满足 WCAG AA `4.5:1` 对比度的最低透明度底线（`--floor`）。
4. **一键导出生产 CSS**：
   - 点击「查看 CSS」或「复制 CSS」即可导出包含当前参数（浅色 `.glass` + 深色 `.glass.is-dark` 声明及棱边折射选项）的即用代码片段。

## 用法

```html
<script type="module" src="component/dp-glasswork-lens.js"></script>
<dp-glasswork-lens scene="paper" preset="lumno" ink="auto"></dp-glasswork-lens>
```

- **属性**：`scene`（`paper | ocean | poster | type`）、`preset`（`lumno | clear | frosted | thick | vivid`）、`ink`（`auto | theme | light | dark`）、`rim`、`edge`、`blur`、`dispersion`、`refraction`（`on | off`）、`theme`（`light | dark`）、`reduced-motion`。
- **方法**：`reset()`、`replay()`、`exportCss()`、`copyCss()`。
- **事件**：`dp-glass-change`、`dp-css-copy`。

## 和原版的差距

- **零外部依赖与纯本地底图**：移除 Tweakpane CDN、Picsum 外链和全部 Apple macOS 壁纸，改用 4 种离线纯 Canvas 原创底图（暖纸网格 / 深海流光 / 几何海报 / 高对比排版）。
- **聚焦核心参数**：将原版独立调参面板精简为最常用的 5 套预设、4 项核心光学滑块（厚度 / 折射 / 模糊 / 色散）与墨色模式切换，可直接嵌入组件库舞台与移动端视口（366px 零溢出）。
- **单组件封装**：所有算法与样式封装进单个原生 Web Component（`<dp-glasswork-lens>`），完整消费 `--dp-*` 主题令牌，支持 `theme="dark"` 与 `reduced-motion`。
