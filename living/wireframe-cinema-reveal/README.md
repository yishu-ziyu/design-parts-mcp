# 电影感线框揭示（Wireframe Cinema Reveal）

原生零依赖 Web Component `<dp-wireframe-cinema-reveal>`：以电影四幕镜头推演展示产品界面如何从三维构造网格与 SVG 线框骨架一步步晕染成真实可交互的工作台卡片。

## 来源与许可

- 交互灵感参考 X 公开界面线框揭示演示（`https://x.com/i/status/2128564598034825353`，无公开源码与许可声明）。
- 组件全部代码、四幕运镜插值、双视口 SVG 线框骨架、径向光影晕染层、可交互工作台卡片与底部时间轴均独立原创编写，零外部依赖。

## 机制拆解

1. **同一时间轴驱动四幕连续转场（0%–100%）**：
   - **第一幕 · 构造网格（0%–25%）**：在 3D 透视斜角下展开发光建筑网格、四角十字对位标、外缘尺寸标尺与光学扫描线。
   - **第二幕 · SVG 线框勾勒（16%–56%）**：通过 `pathLength="100"` 与分段 `stroke-dashoffset`，错峰逐笔绘出外框、侧栏导航、指标卡与波形线框，并在 Z 轴悬浮 `16–22px` 拉开空间层次。
   - **第三幕 · 体积晕染叠合（46%–82%）**：实面工作台由中心向外沿 `clip-path: circle(...)` 辐射显现，波前伴随径向光环与镜面扫光；在 `56%–74%` 区间与悬浮 SVG 线框形成半透双曝叠合瞬间。
   - **第四幕 · 镜头回正落定（72%–100%）**：3D 相机平滑归零、线框渐隐并解锁卡片交互，用户可直接切换工作台页签、点选管线节点、拨动参数开关并触发渲染脉冲。
2. **三档运镜风格**：
   - `dolly`（推轨运镜）：经典发布会斜后推近，带轻微 S 弧偏航。
   - `orbit`（环绕摇臂）：更大水平摇臂弧扫与 Z 轴线框视差分离。
   - `blueprint`（正交俯冲）：高俯角制图台翻转回正。
3. **响应式与无障碍**：
   - 桌面与窄屏（含 `366px` 移动端）均配备对应比例的 SVG 线框层与自适应工作台排版，零横向溢出。
   - 支持 `theme="dark"`、外部 `--dp-*` 主题令牌全量换肤，以及 `prefers-reduced-motion` / `reduced-motion` 减弱动效直达。

## 用法

```html
<script type="module" src="./component/dp-wireframe-cinema-reveal.js"></script>

<dp-wireframe-cinema-reveal
  camera="dolly"
  autoplay
></dp-wireframe-cinema-reveal>
```

### 属性与方法

- `camera`: `"dolly"` | `"orbit"` | `"blueprint"`（默认 `"dolly"`）
- `act`: `"auto"` | `"grid"` | `"wireframe"` | `"bloom"` | `"settled"`（控制定格到指定幕次或全程演播）
- `progress`: `0`–`100` 数值（手动定位进度并暂停）
- `autoplay`: 布尔属性，挂载后自动演播四幕揭示
- `theme`: `"light"` | `"dark"`
- `reduced-motion`: 布尔属性，减弱动效模式
- 实例方法：`replay()`、`play()`、`pause()`、`seek(percent)`

## 和原版演示的差距

- 原版演示偏向视频剪辑式首屏动效；本零件将其工程化为纯 DOM + SVG + CSS 3D 的实时可拖拽组件，支持任意百分位暂停检视并在落定后直接交互。
- 为保证跨设备流畅度与零依赖体积，光影晕染采用纯 CSS 径向波面与镜面渐变模拟，未引入 WebGL 后期泛光管线。
