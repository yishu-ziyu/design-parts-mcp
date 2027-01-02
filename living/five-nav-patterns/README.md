# 五种导航栏（`<dp-five-nav-patterns>`）

## 来源与实现说明

- 来源：形态灵感参考 X 用户 `@yasirahmadnoori` 分享的五种高质感导航菜单设计集（https://x.com/i/status/2133448458199876012，收藏条目 209）。
- 许可：无公开代码与许可声明。本零件仅提取五种风格的交互机制，HTML 结构、CSS 令牌、动效曲线、SVG 图标与中英文示例文案全部原创自写。

## 机制拆解

五种导航共享同一份当前页状态（`value`），点任意一种或用键盘切换，其余四种同步换页，既可以「全部」同屏对比，也可以切换到单一风格放大查看。

1. **磁吸悬浮胶囊（`magnet`）**：
   - 指针进入时寻找最近的一项，按指针与项中心的偏移量 `clamp((x - cx) * 0.38, -16, 16)` 单侧拉伸胶囊。
   - 换项走 `360ms cubic-bezier(0.34, 1.36, 0.64, 1)` 轻微回弹；同项内移动走 `140ms cubic-bezier(0.23, 1, 0.32, 1)`；按下时内层缩放至 `0.94`。
2. **底部聚光导轨（`spotlight`）**：
   - 底部 `180×72px` 强调色径向光晕跟随指针横移，离开后回到当前页上方并降透明度。
   - 每一项文字按距离光晕中心 `clamp(1 - |gx - cx| / (1.4 * width), 0, 1)` 实时混色，当前页底部压一条 `2px` 强调色亮线。
3. **折角阶梯标签（`fold`）**：
   - 相邻标签重叠 `-6px`，按距当前页步数 `d = min(3, |i - active|)` 递减高度（`46px - 6px * d`），当前页拉高到 `48px` 并压住底边线。
   - 右上 `14px` 折角用 `clip-path` 切出，当前页翻为强调色并放大 `1.12`，指针悬停放大至 `1.3`。
4. **浮动岛快捷区（`island`）**：
   - 深底胶囊内未选中项收成 `40px` 圆形图标按钮，仅当前项展开文字标签（`max-width: 9em`）。
   - 再次点击当前项（或按 `ArrowDown` / `ArrowUp` / `Escape`）可展开或收起下方二级快捷区，高度使用 `grid-template-rows: 0fr → 1fr` 平滑过渡，收起态设 `inert`；快捷按钮逐个错开 `40ms` 淡入。
5. **数字角标斜线目录（`index`）**：
   - 斜线 `/` 分隔的编排目录，两位等宽序号叠在标题上方，未读数以右上角小角标呈现，点进该页后自动清零。
   - 当前页与悬停项使用底部强调色细线从左向右展开。

## 无障碍与适配

- **键盘**：五个 `<nav>` 各自维护单一 `tabindex="0"` 游标，支持 `ArrowLeft` / `ArrowRight` / `Home` / `End` 循环切换（传入 `manual` 属性时仅移动焦点，按 `Enter` 或 `Space` 确认）；浮动岛额外支持 `ArrowDown` 进入快捷区、`ArrowUp` / `Escape` 收起。上方风格切换器为 `radiogroup`，同样支持方向键。
- **读屏**：当前页标记 `aria-current="page"`，浮动岛当前项同步 `aria-expanded` 与 `aria-controls`，切页与快捷操作通过 `aria-live="polite"` 播报。
- **响应式与主题**：基于容器查询在桌面双列/宽屏与 `366px` 窄屏下零横向溢出；全面消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font` 令牌，支持 `theme="dark"` 与 `reduced-motion` / `prefers-reduced-motion`。

## 用法

```html
<script type="module" src="./component/dp-five-nav-patterns.js"></script>
<dp-five-nav-patterns
  pattern="all"
  value="2"
  items="概览,项目,动态,团队,设置"
  badges="0,0,12,3,0"
  lang="zh"
></dp-five-nav-patterns>
```

- 属性：`pattern`（`all | magnet | spotlight | fold | island | index`）、`value`（1 起）、`items`（逗号分隔 2–6 项）、`badges`（逗号分隔未读数）、`lang`（`zh | en`）、`manual`、`theme="dark"`、`reduced-motion`。
- 事件：`dp-change`（`{ value, label }`）、`dp-pattern`（`{ pattern }`）、`dp-action`（`{ action, value }`）。
- 方法：`select(n)`、`setPattern(p)`、`toggleTray(open)`。

## 和原版的差距

- 原作为五组独立静态/短视频演示；本零件将五种风格收口到同一套共享状态、统一 `--dp-*` 主题令牌与键盘/读屏规范中，方便同屏对比与直接落地使用。
- 浮动岛的二级快捷区操作与未读角标数据均为内置示例，接入真实业务时监听 `dp-change` 与 `dp-action` 即可。
