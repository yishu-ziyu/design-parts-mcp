# 数字变化六种动效对照台（`<dp-number-transitions>`）

## 来源与许可

- **来源**：Vibe Design Tips 035 · Number Transitions（作者 `@Kubai087`，演示地址：https://vibedesign.tips/035-number-transitions/）
- 本零件严格按 035 期给出的 6 种变化方式、时长、缓动公式与适用场景判断准则独立编写；组件代码、同屏对照界面、SVG 图标与示例文案全部原创自写，未复制原站代码或素材。
- 代码随本仓库许可分发。

## 机制拆解（6 种动效同屏对照）

1. **滚轮（Odometer · 700ms）**：余额与实时总额。每位数字为独立 0–9 纵列滚轮，上下 18% 柔和渐隐遮罩；使用 `back-out`（`c = 0.66`）按涨跌方向滚动不足一圈，个位先动向左错峰 `45ms`，分隔符稳立不动。
2. **插值递增（Count up · 1200ms）**：报表与周期汇总。按 `expo-out`（`1 - 2^(-10t)`）从旧值连续插值到新值，底部联动迷你进度条同曲线变化。
3. **拆位滑入（Slide · 380ms）**：步进数量与席位。仅变化数位沿增减方向在槽位内滑动 70% 高度并伴 `2px` 轻模糊，旧值前 60% 淡出、新值 20%–80% 淡入。
4. **弹跳缩放（Pop · 420ms）**：点赞与即时反馈。图标前 30% 冲至 `1.3×`，随后按阻尼余弦 `1 + 0.3(1 - u)cos(1.25πu)` 回落；计数同步膨胀 70% 幅度（`1.21×`），背后描边轮廓 600ms 扩至 `2.1×` 渐隐。
5. **模糊切换（Blur morph · 460ms）**：跨格式数值（如 `9,980` → `10.4K`）。旧值淡出并模糊至 `6px` 缩至 `0.94`，新值重叠 50% 从 `6px` 与 `1.06` 锐化落位，外框宽度平滑过渡。
6. **翻牌（Flip · 560ms）**：大号倒计时与机械翻页。分体铰链卡配 `perspective(300px)`，前半程旧顶叶下翻 `-90deg` 并渐暗 45%，后半程新底叶按 `back-out`（`c = 0.45`）落下覆盖，仅翻转变化的数位。

全部六种动效由同一条 `requestAnimationFrame` 循环驱动，支持中途随时连点打断并从当前位置顺滑接续；全程启用 `font-variant-numeric: tabular-nums` 防止数字横向抖动，并按 `Intl.NumberFormat` 格式化。

## 用法

```html
<script type="module" src="component/dp-number-transitions.js"></script>
<dp-number-transitions value="1248" speed="1"></dp-number-transitions>
```

属性：`value`（初始数值）、`speed`（`1` | `0.5`）、`theme="dark"`、`reduced-motion`。
方法：`setValue(n)`、`step(delta)`、`randomize()`、`replay()`。事件：`dp-change`。

## 和原版的差距

- 原版演示是分别展示六个独立产品场景并附悬浮调参器；本零件将 6 种动效统一接入同一数值源，放在 3×2（窄屏自动 2×3 / 1×6）同屏网格中，一键增减、跨格式跃迁或随机数值即可同步并排比较手感。
- 点击任意单卡也可单独触发一次重播微调，方便近距离观察单种效果的细节。
