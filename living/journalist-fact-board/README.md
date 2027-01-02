# 调查记者式多源核查台（`<dp-journalist-fact-board>`）

## 灵感与来源

- **来源**：原创设计零件，构想源于编辑部「调查记者式多源交叉核查界面」——将 AI 生成分析稿的事实核验从隐藏角标升级为同屏可视化对照与原地修定。
- **许可与实现**：零依赖单文件原生 Web Component（Shadow DOM），未引用或复制外部源码与素材。

## 核心机制拆解

1. **三态行内校对底线**：
   - **双源印证（`verified`）**：2px 绿色实线，表示一手权威来源与外部独立信源一致。
   - **单源待核（`single`）**：2px 琥珀虚线，表示仅单方口径提及，右侧展示待补证虚线槽位。
   - **信源冲突（`conflict`）**：1.7px 红色波浪线，表示关键数值或统计口径存在分歧。
2. **三栏对照与自适应 SVG 溯源连线**：
   - 桌面宽屏（≥740px）：中栏展示 AI 起草分析段，左栏锚定一手财报/公告，右栏展示外部研报/媒体摘录；SVG 实时测量中栏断言行高与两侧关键数值芯片坐标，绘出三次贝塞尔连线及顶部冲突偏差桥弧。
   - 平板（500–739px）与移动窄屏（<500px）：自动切换为上文下双卡或单栏纵排，并重绘对应的向下分叉或纵向连接线，确保 `366×800` 视口零横向溢出。
3. **原地修正与可撤销核查回执**：
   - 点击「采用一手财报修正」或「补录实录并核证」后，中栏冲突文本原地改写为权威口径，红波浪线立即转为绿实线，SVG 偏差桥弧切换为「已按一手信源对齐」。
   - 底部核查回执栏实时记录核查时刻、断言编号、旧值→新值及信源依据，支持逐条「撤销」或一键「重置」。
4. **主题换肤与生命周期安全**：
   - 完整消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font` 八项设计令牌，并原生支持 `theme="dark"` 与 `reduced-motion`。
   - 严格防重挂重复绑定，卸载时释放 `ResizeObserver`、取消 rAF 与计时器并中止全局 `resize` 监听；全部文本渲染经过 HTML 转义，字典查询均使用 `Object.hasOwn`。

## 用法

```html
<script type="module" src="./component/dp-journalist-fact-board.js"></script>
<dp-journalist-fact-board preset="earnings"></dp-journalist-fact-board>
```

- **属性**：`preset`（`earnings` | `supply`）、`theme`（`light` | `dark`）、`reduced-motion`
- **方法**：`selectClaim(id)`、`nextClaim()`、`prevClaim()`、`resolveClaim(id, mode)`、`undoClaim(id)`、`reset()`
- **事件**：`dp-select`、`dp-resolve`、`dp-undo`、`dp-reset`
