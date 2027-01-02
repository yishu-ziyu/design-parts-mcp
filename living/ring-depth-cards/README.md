# 3D 景深环形卡片（`<dp-ring-depth-cards>`）

## 来源与许可

- 机制参考：@Kubai087 的 Vibe Design Tips #021（https://vibedesign.tips/021-ring-cards/）。
- 许可与原创声明：本零件吸收圆柱有符号曲率投影、内外环双视角、波状翻面与闭合圆轨流体的核心算法思路；全部 Web Component 源码、Canvas 流体背景、几何背面徽标与示例文案均为本库独立编写（MIT 许可），零外部依赖。

## 机制拆解

1. **单一有符号曲率贯通内外环**：12 张卡片闭环排布在周长 `N × step`、半径 `R = N·step / (2π)` 的圆柱弧上，曲率 `c = bend / R`。
   - **内环折射（`bend = +1`）**：观察者位于环内，两侧卡片向视线贴近放大，滑入左右两侧带色散渐层的磨砂玻璃带。
   - **外环景深（`bend = -1`）**：观察者从环外平视，正中卡片保持锐利，两侧与远端按 `max(横向距离模糊, 景深模糊)` 平滑虚化并向页面底色淡出，同时触发由前向后的 180° 波状翻面露出背面几何徽标。
   - 切视角时 `bend` 在 `960ms` 内按 `easeInOutCubic` 连续弯曲，整排卡片自然变形而非硬切。
2. **随焦点流动的流体渐变背景**：舞台底层用 `1/3` 分辨率 Canvas 绘制三团沿闭合圆轨缓慢游走的光晕，调色板随当前焦点卡片以 `1 - exp(-3.8·dt)` 平滑混色，边缘经径向遮罩无缝融入 `--dp-surface`（浅色、深色与陌生主题均可自然融底）。
3. **多通道自然交互**：支持指针 1:1 拖拽与松手惯性滑行吸附、滚轮横向/纵向旋转自动对齐、左右方向键与 `Home`/`End` 步进、`Enter`/`Space` 切视角、以及点击任意非焦点卡片平滑拉到正中。
4. **窄屏零溢出自适应**：通过 `ResizeObserver` 依据实际容器宽度动态计算卡片尺寸（`96px ~ 152px`）、透视距与折射边宽，并在舞台视口内严密裁切，确保 `366px` 移动端下完全零横向溢出。
5. **主题令牌消费**：外框、分段切换器、圆点指示器与步进按钮全面消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font`。

## 用法

```html
<script type="module" src="./component/dp-ring-depth-cards.js"></script>

<dp-ring-depth-cards view="inside" flow="20" blur="12" rim="96"></dp-ring-depth-cards>
```

- 属性：`view`（`inside|outside`）、`flow`（`0..60`）、`blur`（`0..24`）、`rim`（`0..140`）、`active`（`0..11`）、`theme="dark"`、`reduced-motion`。
- 事件：`dp-change`（焦点切换）、`dp-select`（点击当前正中卡片）、`dp-view`（视角切换）。
- 方法：`goTo(index)`、`step(delta)`、`setView(view)`、`replay()`。

## 和原版的差距

- 采用原生 DOM 3D 投影 + 轻量化 2D Canvas 流体背景替代双 Pass WebGL2 Shader，省去 WebGL 上下文与 mipmap 纹理数组依赖，同时保留每张卡的原生键盘聚焦与读屏语义。
- 默认卡片数调整为 12 张并内置原创抽象几何背面徽标，便于在中小尺寸嵌入舞台与移动端 `366px` 视口下保持清晰辨识度。
