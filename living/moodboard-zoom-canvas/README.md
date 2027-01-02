# 逐项放大情绪板画布（`<dp-moodboard-zoom-canvas>`）

## 来源与许可

- 交互灵感参考：X 收藏演示（https://x.com/i/status/2129690934862610540，逐项放大的情绪板画布交互）。
- 许可与原创声明：本零件仅借鉴「同一工作台面内逐项平滑平移缩放聚焦」的交互范式；全部 Web Component 源码、弹簧相机物理引擎、3 套排布方案、6 张纯 SVG/Canvas 原创视觉卡片与文案均为本库独立原创编写（MIT 许可），零外部依赖。

## 机制拆解

1. **统一世界坐标 + 反向旋角摆正**：
   - 6 张参考卡（色板、海报、粗纹亚麻材质、衬线字样、黄金构图、几何徽记）在逻辑坐标系（约 `880×556`）内以不同有机倾角排布，顶部配纸胶带细节与真实软投影。
   - 镜头统一经 `translate3d(vw/2, vh/2, 0) scale(s) rotate(-item.rot) translate3d(-camX, -camY, 0)` 映射到视口中心：聚焦某张斜贴的卡片时，整块画布同步施加 `-item.rot` 反向旋角，让目标卡片水平摆正在视野中央，同时邻卡柔和退隐至 `opacity: 0.34` 保留空间参照。
2. **可打断弹簧相机与 1:1 拖拽平移**：
   - 相机四维状态 `(x, y, scale, rot)` 由临界阻尼弹簧（`stiffness = 135, damping = 22.5`）在 `requestAnimationFrame` 中积分驱动，连续点击不同卡片时平滑拐弯且稳定后自动停帧零消耗。
   - 全景下支持按住拖动平移画布（位移经当前缩放与旋角反变换回世界坐标），松手带轻惯性并柔和钳制在台面边界内；点击空白画布或按 `Escape` 返回全景。
3. **纯矢量与程序化材质样本**：
   - 5 张卡片由纯 SVG 精细绘制（色阶比例、双色展演海报、衬线字样标尺、黄金螺旋网格、光圈徽记构造线），材质卡通过确定性 2D Canvas 实时绘制亚麻经纬织纹、纤维颗粒与压印盲凹圆徽，重挂组件时自动重绘不留空白。
4. **多通道导航与巡览模式**：
   - 底部常驻 6 格紧凑缩略导航条与「返回全景 / 巡览播放」操作栏；巡览模式下按序平滑飞镜检视 6 张参考卡并在末张自动收回全景，任意手动交互即刻平滑接管。
   - 完整响应 `ResizeObserver`，在 `366px` 移动端下自动重算适配缩放与 6 列缩略条，确保零横向溢出。
5. **完整主题令牌消费**：
   - 全面消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font`，兼容浅色、深色（`theme="dark"`）与外部陌生主题换肤。

## 用法

```html
<script type="module" src="./component/dp-moodboard-zoom-canvas.js"></script>

<dp-moodboard-zoom-canvas layout="scattered" zoom="balanced"></dp-moodboard-zoom-canvas>
```

- 属性：`layout`（`scattered|editorial|arc`）、`zoom`（`balanced|close|wide`）、`active`（`-1` 为全景，`0..5` 为对应卡片）、`theme="dark"`、`reduced-motion`。
- 事件：`dp-focus`（`{ index, item, mode }`）、`dp-tour`（`{ playing, index }`）、`dp-layout`（`{ layout }`）。
- 方法：`focusItem(index)`、`resetOverview()`、`step(delta)`、`startTour()`、`stopTour()`、`toggleTour()`、`replay()`。

## 和原版的差距

- 原演示为完整全屏创意画布里的图片与视频贴片；本零件将其提炼为可嵌入任意页面与 366px 窄屏的零依赖单文件组件，并以 6 张纯 SVG/Canvas 原创视觉参考卡替代外部位图素材，开箱即用且离线零请求。
- 新增散落桌台 / 错落画墙 / 弧形陈列三种排布切换、三档特写倍率、巡览播放及完整键盘无障碍路径。
