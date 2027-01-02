# 风格卡片抽卡选择器（`<dp-style-gacha-picker>`）

## 来源与许可

- 灵感来源：X 收藏 `https://x.com/i/status/2087722162065158590`（风格卡片抽卡与「惊喜一下」入口）。
- 实现说明：零外部依赖原创原生 Web Component，全部 8 套视觉风格的微缩构图预览、色板配方、筛选分类、非线性减速轮跳算法与无障碍交互均为独立编写，未复制任何第三方代码或图像素材。

## 机制拆解

1. **8 套原创微缩风格卡片**：
   - `暖纸编辑`（纸墨）、`暗房霓虹`（光影）、`建筑蓝图`（栅格 / 光影）、`陶土手作`（纸墨）、`终端等宽`（栅格）、`瑞士网格`（栅格）、`雾面玻璃`（光影）、`墨印版画`（纸墨）。
   - 每张卡在 16:10 预览窗内用纯 CSS / 内联 SVG 呈现该风格的标志性版式与材质，下方配风格名、三色色板豆与气质短签。
2. **非线性减速停格抽卡（「惊喜一下」）**：
   - 仅在当前筛选可见集合中抽选，且在多于 1 张时优先避开当前已选，保证每次点击都有变化。
   - 生成 14～17 步不连续重复的游标路径，按 `delay(i) = 46 + (i / (N - 1))^2.35 × 265 ms` 从约 46ms 快速跃动一路减速至 311ms 停格，目标卡落定时做轻弹反馈并弹出底部「惊喜抽中」回执。
   - 过程完全可打断：轮跳期间再次点击「惊喜一下」会立即定格至目标卡，点选任意卡片或切换筛选会立即取消未完成的定时队列。
   - 在 `reduced-motion` 或系统开启减弱动效时，跳过高频轮跳动画，直接一步落定并更新回执与读屏播报。
3. **无障碍与键盘导航**：
   - 卡片网格采用 `role="radiogroup"` + roving `tabindex`，支持方向键（按实时渲染列数上下左右移动）、`Home` / `End`、`Enter` / `Space` 选择，以及按 `R` 键随时触发抽卡。
   - 底部回执条提供三枚可点击复制的 HEX 色票，操作状态通过 `aria-live="polite"` 播报。
4. **宿主主题适配**：
   - 外壳、筛选栏、卡片底板、强调按钮与回执条全部直接消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font` 八项主题变量，同时支持 `theme="dark"` 与外部换肤。

## 用法

```html
<script type="module" src="./component/dp-style-gacha-picker.js"></script>
<dp-style-gacha-picker value="editorial-warm" filter="all"></dp-style-gacha-picker>
```

- **属性**：`value`（风格 ID）、`filter`（`all` / `paper` / `grid` / `light`）、`columns`（`auto` / `compact`）、`lang`（`zh` / `en`）、`theme="dark"`、`reduced-motion`。
- **方法**：`roll()` / `surprise()`、`select(id)`、`setFilter(category)`。
- **事件**：
  - `dp-select`：`detail` 含 `{ id, name, enName, tags, palette, recipe, source }`（`source` 为 `"click"` / `"gacha"` / `"keyboard"` / `"api"`）。
  - `dp-filter`：`detail` 含 `{ filter, count }`。

## 和原版参考的差距

- 原始参考偏重视觉概念展示，本零件将其提炼为可嵌入任意页面的通用基础控件，补齐了分类筛选、可打断减速停格算法、键盘行列导航、色值一键复制回执、`--dp-*` 主题换肤与 `reduced-motion` 直达退化。
