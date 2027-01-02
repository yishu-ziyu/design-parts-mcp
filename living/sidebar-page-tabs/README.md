# 侧边栏多页标签（`<dp-sidebar-page-tabs>`）

## 来源与许可

- 参考来源：X 收藏 `https://x.com/i/status/2129325441605394801`（BoardUI 三页独立可定制侧边栏标签页交互思路）。
- 许可与原创声明：无公开源码复制，本组件（Web Component、样式、SVG 图标、状态机与中英文示例数据）全部从零独立编写。

## 机制拆解

1. **三页独立状态容器**：默认提供「项目」「收藏」「记录」三页，组件内部用 `selectedByPage` 与 `collapsedByPage` 分别记忆每一页的当前选中项与分组展开/收起状态，切页往返互不干扰。
2. **跟手胶囊滑块**：顶部标签轨内置单一浮动胶囊（底缘带 2.5px 强调色短条）。点击切页时以 `260ms cubic-bezier(0.3, 1.12, 0.36, 1)` 滑移并自适应标签宽度；横向按住拖动时关闭过渡，滑块实时跟随指针并在两端施加最多 `2.5px` 的阻尼，松手后自动吸附到最近标签并提交切页。
3. **方向感知内容淡滑**：按新旧页索引差计算方向 `dir`，旧页以 `140ms ease-out` 反向轻移 `12px` 淡出，新页以 `240ms cubic-bezier(0.22, 1, 0.36, 1)` 正向从 `14px` 滑入，连续快切时自动取消在途动画防残影。
4. **原地自定义重命名与固定首页**：点击右上角定制按钮、双击标签或按 `F2` 展开内联定制栏，可重命名当前页（`ResizeObserver` 同步滑块宽位）、切换固定默认页（标签与底栏实时显示固定标记）或一键恢复默认。
5. **键盘与无障碍**：标签栏采用 roving `tabindex`，支持 `←` / `→` / `Home` / `End` / `F2` / `Alt+P`；导航列表支持 `↑` / `↓` / `Home` / `End`；收起的分组与隐藏页面均设置 `inert` 与 `aria-hidden="true"`；所有状态变更通过 `aria-live="polite"` 播报。

## 用法

```html
<script type="module" src="./component/dp-sidebar-page-tabs.js"></script>
<dp-sidebar-page-tabs active="projects" pinned="projects" density="comfortable" lang="zh"></dp-sidebar-page-tabs>
```

- **属性**：`active`、`pinned`、`lang`（`zh` / `en`）、`density`（`comfortable` / `compact`）、`workspace`、`customizing`、`theme="dark"`、`reduced-motion`。
- **JS 属性与方法**：`el.pages = [...]`、`el.selectPage(id)`、`el.renamePage(id, label)`、`el.pinPage(id)`、`el.toggleGroup(pageId, groupId)`、`el.selectItem(pageId, itemId)`、`el.reset()`。
- **事件**：`dp-page-change`、`dp-item-select`、`dp-group-toggle`、`dp-page-rename`、`dp-page-pin`（均设 `bubbles: true, composed: true`）。
- **主题令牌**：消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font`，支持深浅双主题与外部陌生主题换肤。

## 和参考概念的差异

- 聚焦「多页独立导航 + 跟手滑块 + 重命名/固定」这一核心通用控件切片，去掉了特定产品的业务菜单与后端持久化逻辑，所有变更以自定义事件向外抛给宿主应用接管。
- 补充了完整 WAI-ARIA Tabs 与列表方向键导航、收起态 `inert` 隔离、减弱动效开关以及 366px 窄视口零溢出适配。
