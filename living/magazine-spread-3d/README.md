# 3D 双页杂志跨页（`<dp-magazine-spread-3d>`）

## 来源与许可

- 参考灵感：Paper Design Mono 3D 交互杂志跨页展示（https://paper.design/mono，经 https://x.com/i/status/2107870125672013847 收录）。
- 许可与原创声明：无复用任何外部源码、位图或文案。本目录的 3D 嵌套竖条翻页引擎、光照阴影计算以及 12 面瑞士网格几何版画全部由原生 Web Component 与内联 SVG 规则原创生成。

## 机制拆解

1. **嵌套竖条弯曲（Nested Strip Hinge）**：全书共 6 张双面纸（12 面），每张纸沿水平方向拆分为 10 道首尾嵌套的 `preserve-3d` 竖条。第 0 条锚定在中缝，后续每条相对前一条旋转微小差角，叠加后形成连续的弧面弯折，不需要 WebGL 也能呈现纸张弓起。
2. **统一物理状态驱动**：每张纸仅维护翻页角 `A`（0°–180°）、悬停微掀 `pk` 与弯曲权重 `cf`。竖条法线与顶侧光向量做点积生成实时明暗层；翻动页向底层投影的长度和透明度、左右两叠纸的底边厚度以及桌面落地影全部从同一组角度实时推算。
3. **跟手拖拽与轻甩惯性**：按住页角拖动时，用 `acos(1 - 2f)` 将指针水平位移映射为自然翻页角，松手时结合当前进度（>50%）与末段指针速度（>450px/s）判断完成翻页还是弹性回落。
4. **单页放大与瑞士网格检视**：点击「放大细看」或按 `Z` 键，镜头平滑推近到当前单页并允许平移浏览细节；开启「网格」或按 `G` 键可在正文跨页上叠加六栏 × 基线参考网。
5. **窄屏自适应**：容器宽度低于 `640px`（如 `366px` 移动端）时自动切换单页检视模式，镜头自动居中当前半页并逐面翻阅，确保零横向溢出。
6. **主题变量实时联动**：通过 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font` 同步控制书桌、控件与 SVG 版画配色，深浅主题和外部换肤均自动生效。

## 用法

```html
<script type="module" src="./component/dp-magazine-spread-3d.js"></script>
<dp-magazine-spread-3d spread="2" layout="auto" lang="zh"></dp-magazine-spread-3d>
```

- 属性：`spread`（0–6）、`layout`（`auto` / `double` / `single`）、`lang`（`zh` / `en`）、`grid`、`theme="dark"`、`reduced-motion`。
- 方法：`next()`、`prev()`、`goTo(n)`、`setZoom(on, side?)`。
- 事件：`dp-turn`，`detail` 含 `{ spread, pages: { left, right } }`。

## 和原版的差距

- 原站使用独立定制的高分辨率排版图像与 WebGL 曲面网格；本零件为了零依赖与主题换肤能力，采用纯 CSS 3D 10 段竖条近似柱面弯曲，页面内容改为实时跟随 `--dp-*` 主题令牌重绘的纯矢量瑞士网格几何版画。
- 竖条离散近似仅模拟沿书脊方向的单轴弯曲，不含自由斜角折耳（corner fold）的二维曲面变形。
