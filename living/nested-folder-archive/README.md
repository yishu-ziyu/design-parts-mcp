# 四层嵌套文件夹归档（`<dp-nested-folder-archive>`）

## 来源与许可

- **交互参考**：David Oti（[@iamdavidoti](https://x.com/i/status/2132438490533233081)）公开分享的四层嵌套文件夹拖放归档演示（无源码仓库与许可声明）。
- **实现说明**：仅吸收其「拖拽悬停逐层钻入、级联父级上下文、吸入确认与撤销」的交互机制；全部组件源码、分层文件夹立体图标、安全三角判定、四层示例目录结构与文案均为原创零依赖原生 Web Component，未复制任何截图、壁纸或外部源码。

## 机制拆解

1. **四层语义结构**：顶层（L1）→ 分类（L2）→ 子目录（L3）→ 归档槽（L4）。顶部面包屑实时记录完整路径，并与 4 段深度指示点同步更新，点击或拖入悬停在任意上级面包屑均可即时退回。
2. **停驻自动钻入与视觉预告**：拖起卡片后，指针停在含下级目录的文件夹上会抬起文件夹前盖并走满底部停驻进度条（默认 `340ms`，可在 `160–800ms` 间调节），到点自动钻入下一层。
3. **级联参考栏与安全三角**：宽屏 `cascade` 模式下左侧保留上一层级参考栏；指针从父级栏斜向移入当前子级栏时开启 `380ms` 安全三角保护，避免划过兄弟文件夹造成误切。
4. **缩小吸入与可撤销回执**：松手后悬浮卡以 `300ms cubic-bezier(0.22, 1, 0.36, 1)` 缩至 `0.18` 吸入目标槽，目标计数递增并在底栏弹出完整路径回执与一键撤销（亦支持 `⌘Z` / `Ctrl+Z`）。
5. **拖出取消与键盘逐层归档**：拖出归档框外松手或按 `Escape` 即平滑弹回队列；键盘聚焦条目后按 `Enter`/`Space` 选中，方向键选目录、`Enter` 逐层钻入并在归档槽完成吸入，`Shift+Enter` 可直存中间层，`Backspace` 返回上级。
6. **深浅双主题与减弱动效**：完整消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font` 令牌，并在 `reduced-motion` 下关闭位移与缩放过渡。

## 用法

```html
<script type="module" src="./component/dp-nested-folder-archive.js"></script>
<dp-nested-folder-archive mode="cascade" dwell="340"></dp-nested-folder-archive>
```

- **属性**：`mode`（`cascade` / `deck`）、`dwell`（停驻毫秒数）、`theme="dark"`、`reduced-motion`。
- **数据属性**：可通过 `el.data = { items, tree }` 注入自定义待归档条目与最多四层目录树。
- **事件**：`dp-drill`、`dp-archive`（含 `item`、`targetId`、`path`、`pathIds`）、`dp-undo`、`dp-cancel`。
- **方法**：`replay()`（自动演示跨四层归档）、`undo()`（撤销最近一次归档）、`reset()`（重置队列与目录计数）。

## 和原版演示的差距

- 原版演示面向 macOS 桌面全屏壁纸与镜头缩放场景，强依赖特定系统壁纸与桌面图标排布；本组件收敛为可直接嵌入任意 Web 工作台的语义化原生 Web Component，接入统一 `--dp-*` 主题令牌，并补充了完整的键盘逐层归档流与 366px 窄屏单层下钻适配。
