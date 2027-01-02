# 彩底加色通透文字（`<dp-plus-lighter-text>`）

## 来源与许可

- **灵感来源**：X 收藏帖子 `https://x.com/i/status/2132510977698783668`（介绍用 `mix-blend-mode: plus-lighter` 让彩色背景上的半透明文字更通透干净）。
- 本目录的全部交互对照台、程序化底景、光学色度读数、`isolation: isolate` 穿透演示与源码均由本库原创独立编写，未复制外部代码或图片素材。
- 代码随本仓库许可分发。

## 机制拆解

### 1. 为什么普通 `rgba` 在彩底上会发灰？

假设底层彩色像素为 `C_bg = (R, G, B)`，覆盖一层白色半透明文字 `rgba(255, 255, 255, α)`：

- **普通 `source-over`**：`C_out = α + (1 - α) × C_bg`。底色通道被乘以 `(1 - α)`，色度（`max - min`）按比例塌缩，因此中明度高饱和底上的文字与底色交界处显得发灰、发闷。
- **`mix-blend-mode: plus-lighter`**：采用 Porter-Duff `lighter` 加色公式 `C_out = min(1, C_bg + α)`。通道直接线性抬升，不乘 `(1 - α)`，既提高可读明度又尽可能保留底色色相与彩度。

### 2. `isolation: isolate` 的双面作用

- **外层彩底容器必须隔离**：给彩色卡片自身设 `isolation: isolate`，把加色混合限制在卡片内部，避免半透明区域与外部浅色页面背景叠加导致文字过曝消失。
- **内层玻璃胶囊切忌误隔离**：若文字放在彩底之上的半透明暗色玻璃胶囊里（如 `background: rgba(14, 18, 30, 0.44)`），一旦给胶囊加上 `isolation: isolate`（或 `opacity < 1`、`transform`、`backdrop-filter` 等会建立独立合成层的属性），`plus-lighter` 就只能与胶囊自身的暗灰底混合，最终在 `α_s + α_b ≥ 1` 时合成不透明死灰并完全盖住底层彩光。

## 用法

```html
<script type="module" src="component/dp-plus-lighter-text.js"></script>
<dp-plus-lighter-text backdrop="gradient" hue="225" saturation="86" alpha="0.58"></dp-plus-lighter-text>
```

- **属性**：`backdrop`（`gradient` | `photo` | `glass`）、`hue`（`0`–`360`）、`saturation`（`20`–`100`）、`alpha`（`0.2`–`0.95`）、`isolate`（布尔开关）、`theme="dark"`、`reduced-motion`。
- **方法**：`setBackdrop(name)`、`setHue(deg)`、`setSaturation(pct)`、`setAlpha(val)`、`setIsolate(bool)`、`reset()`、`getCssSnippet()`。
- **事件**：`dp-change`（参数变更）、`dp-copy`（复制 CSS 回执）。

## 兼容性与使用边界

- `mix-blend-mode: plus-lighter` 已获现代 Chrome / Edge / Safari / Firefox 原生支持；旧引擎会自动降级为普通 `normal` 混合，不会导致内容不可见。
- 适合中明度高饱和彩色底面；极浅色或纯白底面会使加色结果迅速饱和为纯白，应避免启用。
