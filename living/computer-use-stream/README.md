# 屏幕操作动作流（`<dp-computer-use-stream>`）

## 来源与实现说明

- 灵感来源：`https://www.axstream.dev/`（桌面操作流式动作语言与回放条的公开展示，经本机 ego 浏览器书签收录）。
- 许可与边界：原站未附带可核对的开源许可声明。本组件只借鉴「用结构化动作令牌描述桌面操作 + 同步画面 + 可回溯回放条」这一交互思路；令牌语法、迷你桌面插画、动效节奏与全部实现代码均为原创零依赖原生 Web Component，未复制原站代码、素材或文案。

## 机制拆解

**单时间轴纯函数**：`compute(t, reducedMotion)` 把毫秒时间直接折叠出完整画面状态——准星坐标、虚线轨迹、点击脉冲、搜索框聚焦与文字、列表滚动偏移与选中行、命令面板、导出进度条、完成提示和底部键帽。流式播放、点击令牌回溯定格、拖动底部回放条共用同一条时间轴，无需维护多份互斥状态。

**六类结构化令牌**：

| 令牌 | 迷你桌面联动效果 |
| --- | --- |
| `move(x, y)` | 准星沿偏移 12% 的二次贝塞尔弧线飞向目标，显示虚线轨迹与落点圈 |
| `click` | 准星圈按下收缩，在当前位置荡开双层脉冲波，并触发命中元素的聚焦或选中 |
| `type("...")` | 目标输入框逐字长出，底部键帽依次回显刚敲下的字符 |
| `key(⌘K)` / `key(↵)` | 屏幕底部弹入键帽浮层，打开命令面板或确认执行动作 |
| `scroll(0, 200)` | 列表平滑滚动，右侧滚动条随进度浮现 |
| `wait(1200ms)` | 选中行内导出进度条推进，末尾弹出完成提示 |

**人工接管与重播**：点「接管」立刻暂停 Agent，准星淡出为幽灵参考点、切换为人工光标并在迷你桌面框上显示接管边框；用户在迷你桌面上点击或敲键盘时，操作以虚线「你」令牌写入同一条动作流，并在屏幕上方回显深色键帽。点「交还 Agent」恢复控制权；点「重播」清空动作流从零开始重新流式播放。

**生命周期与可访问性**：`connectedCallback` 使用 `AbortController` 绑定事件，重挂时不重复注册监听；`disconnectedCallback` 取消所有 `requestAnimationFrame` 与定时器并归零，自动退出接管态；完整支持键盘方向键导航令牌、原生滑块回放条、`aria-live` 状态播报、`theme="dark"` 与 `reduced-motion`。

## 用法

```html
<script type="module" src="./component/dp-computer-use-stream.js"></script>
<dp-computer-use-stream speed="1"></dp-computer-use-stream>
```

- 属性：`speed`（`0.25`–`4`，默认 `1`）、`theme="dark"`、`reduced-motion`、`loop`、`autoplay="false"`。
- 方法：`play()`、`pause()`、`replay()`、`seek(step)`、`takeover()`、`release()`。
- 事件：`dp-step`、`dp-mode`、`dp-takeover`、`dp-release`、`dp-replay`。
- 主题令牌：`--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font`。

## 和原版的差距

- 原站面向真实的远程桌面视频流与真实系统事件回放；这里用纯 SVG 迷你桌面和内置 10 步示范脚本呈现完整交互机制，接入真实 Agent 时只需将实时动作事件追加到流中并替换为真实画面源。
