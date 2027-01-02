# 级联菜单（`<dp-cascade-menu>`）

## 来源与许可

- **机制来源**：Vibe Design Tips 第 002 期（`@Kubai087`）— <https://vibedesign.tips/002-cascade-menu/>
- **实现说明**：本零件仅吸收 002 期关于安全三角区、三段延时、顶层弹层定位与微交互节奏的机制思路；全部组件代码、纯函数几何算法、矢量图标、示例菜单数据及安全区调试叠层均为原创独立编写，无外部依赖。

## 核心机制拆解

1. **四组具名时序常量（`CASCADE_TIMINGS`）**
   - **开启防抖（220ms）**：鼠标悬停在文件夹行上 220ms 后才展开子菜单；悬停在普通行上 220ms 后收起更深层；中途移开立即取消。触屏点击零延时生效。
   - **安全三角区（Safe Triangle）**：子菜单打开后，取最近两次有效位移中的**较旧点**作为顶点（避免退化到当前点），连接子菜单近边（向右展开取左边，向左翻转取右边）的顶角与底角构成三角形，并在父菜单靠近子菜单的一侧划出 `min(90px, max(56px, 43% × 父宽))` 的活跃安全带。用三条边叉积同号判定指针是否落在三角区内。
   - **安全窗复检与上限（80ms / 1200ms）**：指针落入安全区并擦过其他兄弟行时，该行被标记为 `skipped` 且**不高亮、不切换**；每 80ms 复检一次，离开安全区或连续停留满 1200ms 后自动放行，确保停稳想切行的用户不会卡死。指针一旦进入子菜单即解除全部保护。
   - **离场关闭宽限（360ms）**：指针离开触发器、全部已开层级及安全区后延迟 360ms 关闭；期间回到有效区即取消；点击外部立即关闭。
   - **拖拽悬停展开（420ms）**：拖拽内容经过文件夹行时启用更从容的 420ms 延时自动展开，并支持 `dp-drop` 投放事件。

2. **状态机驱动行高亮**
   - 菜单行不使用 CSS `:hover`，高亮完全由 `data-state="hovered" | "active" | "skipped"` 控制，彻底避免被安全三角区跳过的行闪亮。

3. **顶层渲染、贴边翻转与视口钳制**
   - 每级菜单使用原生 `popover="manual"`（`showPopover()` / `hidePopover()`）挂入 Top Layer，不被父容器滚动或吸顶栏裁切，也无需手写 `z-index`。
   - 优先使用 CSS Anchor Positioning（`anchor-name: --cascade-<level>` + `position-try-fallbacks: flip-inline`）实现向右展开、与父级重叠 8px、首行对齐及贴边向左翻转；在不支持 Anchor Positioning 或窄屏（如 366px 移动视口）下自动回退至 JS 视口钳制定位，确保零横向溢出。

4. **视觉质感与动效**
   - 菜单展开使用 `@starting-style` + `transition-behavior: allow-discrete`，透明度 170ms、位移与微缩放 360ms 配合轻弹性曲线 `cubic-bezier(0.2, 1.45, 0.35, 1)`。
   - 文件夹图标在子菜单开闭时以 `460ms cubic-bezier(0.22, 1, 0.36, 1)` 连续翻盖变形。
   - 浅色与无蓝偏中性深色主题通过 `--dp-*` 令牌驱动，主题切换时背景、文字、描边与阴影经 500ms 交叉过渡；完整支持 `prefers-reduced-motion` 与 `reduced-motion` 属性。

5. **可选安全三角区调试层（`debug`）**
   - 默认关闭；开启后在 Top Layer 绘制 16% 蓝色填充 + 虚线描边的实时安全三角区、父级安全带与底部实时计时器 HUD（显示安全区复检进度、开启/拖拽/离场剩余毫秒及当前展开方向）。

## 用法

```html
<script type="module" src="./component/dp-cascade-menu.js"></script>
<dp-cascade-menu label="工作区导航" root-title="工作区导航"></dp-cascade-menu>
```

- **属性**：`label`、`root-title`、`theme="dark"`、`debug`、`reduced-motion`、`hide-status`。
- **JS 属性与方法**：`el.items = [...]`（树节点格式 `{ id?, label, icon?, href?, children? }`）、`el.open()`、`el.openPath([1, 0])`、`el.close(restoreFocus)`、`el.debug = true`。
- **事件**：`dp-open`、`dp-close`、`dp-select`（`detail: { item, path }`）、`dp-drop`（`detail: { item, path, data }`）。
- **纯函数导出**：模块额外导出 `CASCADE_TIMINGS`、`crossSign`、`pointInTriangle`、`computeSafeBandWidth`、`buildSafeTriangle`、`isPointerInSafeZone`，可直接做单元测试。

## 与 002 原文演示的差异

- 示例树结构与图标采用全新的中文设计工作区场景与原创 SVG 路径，避免复用演示素材。
- 在 CSS Anchor Positioning 基础上增加了 366px 级移动窄屏的视口防溢出回退，保证移动端双视口下不发生横向越界。
- 全面接入 `--dp-*` 主题语义变量，在保持 002 期默认磨砂质感与中性深色灰阶的同时，支持任意宿主主题无缝换肤。
