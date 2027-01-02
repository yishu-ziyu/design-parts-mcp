# AI 思考光球（`<dp-thinking-orbs>`）

## 来源与许可

- **灵感来源**：Jakub Antalik 的 Thinking Orbs（https://orbs.jakubantalik.com/）所呈现的动态思考光球视觉意象。
- **原创声明**：本零件的 WebGL2 片元着色器、Canvas 2D 退路、状态机连续过渡算法、交互控件、三种展示形态与四套色板均为本库原创自写，未使用原站任何代码、素材、着色器或配色数值。代码随本仓库许可分发。

## 机制拆解

1. **三层着色器结构**：单次全屏三角形片元渲染，按球面法线与折射向量（折射率 0.72）合成三层——反向旋转的深层光芯、经过两次三维 FBM 域扭曲与径向旋涡扭转的液态能量层、以及带菲涅尔边缘高光、玻璃厚度吸收与跟随指针移动主高光的外壳层。
2. **相位积分与平滑状态机**：五种 AI 状态（静息呼吸 `idle`、专注倾听 `listening`、深度推演 `thinking`、灵光输出 `speaking`、阻塞提醒 `alert`）由 15 个连续物理/节律参数与 3 色色板定义。状态切换时参数按时间常数 `τ = 0.42s` 指数趋近目标，旋转角 `rot` 与流动相位 `flow` 通过角速度对 `dt` 积分累加，杜绝切态时转速或画面跳变。
3. **三种形态与自适应画质**：
   - `form="hero"`：大球特写，右侧同步展示角速度、波纹频率、色温实时读数及状态/色板单选组。
   - `form="inline"`：输入框左侧 48px 迷你状态球，随聚焦、键入、回车发送自动演绎「倾听 → 推演 → 输出 → 静息」，空提交触发「阻塞提醒」。
   - `form="compare"`：五态同屏对比网格，每个光球带独立种子相位，点选任意卡片即切换当前态。
4. **生命周期与降级**：支持无 WebGL2 环境的 Canvas 2D 多层径向渐变退路；离屏（`IntersectionObserver`）与页面隐藏（`visibilitychange`）自动暂停循环；连续掉帧自动下调渲染分辨率至 0.5×；`prefers-reduced-motion` 或 `reduced-motion` 下停循环输出静态帧；卸载时释放着色器程序、`WEBGL_lose_context` 并清空全部 rAF 与定时器，重挂自动重建恢复渲染。

## 用法

```html
<script type="module" src="component/dp-thinking-orbs.js"></script>
<dp-thinking-orbs state="thinking" form="hero" palette="aurora"></dp-thinking-orbs>
```

- **属性**：`state`（`idle | listening | thinking | speaking | alert`）、`form`（`hero | inline | compare`）、`palette`（`aurora | ember | mono | theme`）、`theme="dark"`、`reduced-motion`、`level`（0–1，倾听态外部音量驱动）、`placeholder`。
- **事件**：`dp-orb-state`（`{ detail: { state } }`）、`dp-orb-palette`（`{ detail: { palette } }`）。
- **方法**：`setState(s)`、`replay()`。

## 和原版意象的差异

- 原站聚焦多种静态/动态光球艺术变体展示；本零件收敛为面向真实 AI 产品的五态语义状态机，并补齐实时参数仪表、输入框行内联动形态、五态同屏对比、跟随 `--dp-*` 主题令牌动态换肤及完整的键盘与读屏无障碍支持。
