# 逆向弹簧手感台（`<dp-spring-curve-reanimator>`）

## 来源与许可

- 灵感来源：X 收藏 209 中展示的 Reanimate 动画手感反推与弹簧拟合器（https://x.com/i/status/2116006291852423247，`reanimate.niazmorshed.dev`）。
- 许可与原创声明：无源码搬运或外部库依赖。本组件的二阶阻尼闭式反推算法、画布双控点交互、三件同步实物预览、CSS `linear(...)` 采样简化器与文案全部原创自写。

## 机制拆解

1. **目标体感闭式反推物理参数**：
   - 给定用户拖出的**过冲幅值** $O \in [0, 0.42]$，欠阻尼区间按闭式公式 $\zeta = \frac{-\ln O}{\sqrt{\pi^2 + \ln^2 O}}$ 直接解出阻尼比（$O = 0$ 时平滑落回临界阻尼 $\zeta = 1.00$）。
   - 给定用户拖出的**落定收敛时长** $T_s \in [180\text{ms}, 1600\text{ms}]$，利用全阻尼区间单调光滑的解析包络 $g(\tau, \zeta) = e^{-\zeta \tau} / \sqrt{1 - \zeta^2 + 1/(1 + \zeta\tau)^2} = 0.008$ 二分求得无量纲收敛时间 $\tau_s(\zeta)$，再由 $\omega_n = \tau_s / T_s$ 得到：
     - $k = m \cdot \omega_n^2$（`stiffness`）
     - $c = 2\zeta\sqrt{k m}$（`damping`）
   - 质量 $m \in [0.5, 3.0]$ 支持步进调节，按比例缩放 $k$ 与 $c$ 以直观展示质量对引擎系数的影响。
2. **画布双控点与五种预设体感**：
   - 内置「清脆无过冲」「iOS 抽屉」「轻弹徽章」「厚重阻尼」「橡胶回弹」五套目标体感。
   - 画布上提供「峰值过冲点」与「落定收敛时长手柄」，均支持指针拖拽（带 `setPointerCapture` 防脱手）与键盘焦点方向键微调，拖动时曲线、过冲阴影、CSS 采样锚点与参数读数 60fps 联动更新。
3. **三件实物同步预览**：
   - 右侧弹窗入场、滑块切档与卡片浮起三件可交互微组件共享同一解析弹簧求解器，并与左侧画布游标严格同频；支持单件点击重播、一键重播三件以及 `1× / 0.35×` 慢放细看回弹细节。
4. **原生 CSS `linear(...)` 与 JS 代码导出**：
   - 对 `[0, T_s]` 做 160 点高密度采样后使用 Ramer-Douglas-Peucker 折线简化（容差 `0.0028`），保留 16–32 个关键点并生成可直接粘贴的 CSS `transition: transform <ms>ms linear(...)`；同时提供零依赖 JS 弹簧参数与步进求解器代码，支持一键复制。

## 用法

```html
<script type="module" src="./component/dp-spring-curve-reanimator.js"></script>
<dp-spring-curve-reanimator preset="badge" code-format="css" speed="1"></dp-spring-curve-reanimator>
```

- 属性：`preset`（`crisp` | `drawer` | `badge` | `heavy` | `rubber`）、`overshoot`（`0`–`42`，百分比）、`duration`（`180`–`1600`，毫秒）、`mass`（`0.5`–`3.0`）、`code-format`（`css` | `js`）、`speed`（`1` | `0.35`）、`theme="dark"`、`reduced-motion`。
- 方法：`setPreset(name)`、`setSpring({ overshoot, duration, mass })`、`replay()`、`getCssLinear()`、`getJsCode()`、`copyCode()`。
- 事件：`dp-change`（携带 `{ preset, overshoot, duration, mass, stiffness, damping, zeta, css, js }`）、`dp-copy`（携带 `{ format, text }`）。

## 和原版演示的差距

- 原站点还支持直接从屏幕录屏或外部视频帧抽取位移轨迹再做最小二乘曲线拟合；本组件聚焦纯前端零依赖的「手感直觉反推」工作流，将输入收敛为画布双控点与五种经典体感预设，确保离线、轻量、开箱即用。
