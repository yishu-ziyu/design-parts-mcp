# 常驻协同伙伴坞站（`<dp-ambient-companion-dock>`）

## 来源与许可

- 许可：原创原生实现（MIT）。
- 灵感方向：参考 X 收藏 209 中关于 Grok Bot 协同角色界面的设计思路（`https://x.com/i/status/2095570958350499868`——角色常驻不抢戏、状态一眼清、团队协作交接）。全部组件代码、SVG 图形与中文示例文案均独立原创编写。

## 机制拆解

1. **36px 角落呼吸状态环（四态一眼区分）**：
   - **空闲旁听（`listening`）**：浅灰发丝环 + 3.6s 柔和中心呼吸点，存在感降到最低。
   - **后台检索中（`searching`）**：主题色轨道流光弧 1.35s 匀速绕行 + 中心点轻脉冲，短签标出当前活跃角色。
   - **有 1 条新发现待阅（`finding`）**：主题色双环轻扩散（2.6s）+ 右上角 `1` 等宽计数微徽标。
   - **需你拍板（`approval`）**：琥珀色外环与脉冲光圈（1.9s）+ 右上角 `!` 拍板徽标，和普通检索/发现清晰拉开层次。
2. **原地弹簧展开与多角色接力条**：
   - 点击 36px 呼吸环从角落锚点原地由 `scale(0.92)` 弹簧展开（`340ms cubic-bezier(0.22, 1.18, 0.36, 1)`），展开后仍贴靠角落，不遮挡主画布核心区。
   - 接力条串联「检索员 → 核查员 → 起草员」，已完成连线高亮填满，活跃交接段呈现脉冲光点沿轨移动；点击任意角色可查看该角色当前单行交接回执。
3. **单行免打断速批卡与阅毕自动收拢**：
   - 发现与待拍板统一压缩为单行说明 + 主次胶囊按钮（支持 `Y` / `N` 键盘速批），不弹阻塞式对话框。
   - 采纳、批准或暂缓后，主画布对应块就地高亮更新，速批行转为回执并走 1.6s 底部进度细线；指针停留在面板内自动暂停倒计时，可随时一键撤销，倒计时结束自动收拢回 36px 安静呼吸环。

## 用法

```html
<script type="module" src="./component/dp-ambient-companion-dock.js"></script>

<!-- 带工作区预览画布的完整演示模式 -->
<dp-ambient-companion-dock state="approval" corner="bottom-right" expanded></dp-ambient-companion-dock>

<!-- 仅嵌入角落坞站本身，直接贴合真实业务画布 -->
<dp-ambient-companion-dock mode="dock-only" state="listening" corner="bottom-right"></dp-ambient-companion-dock>
```

- **属性**：`state`（`listening` / `searching` / `finding` / `approval`）、`expanded`、`corner`（`bottom-right` / `bottom-left`）、`mode`（默认工作区预览，设 `dock-only` 仅渲染角落坞站）、`theme="dark"`、`reduced-motion`。
- **方法**：`open()`、`close()`、`runRelay(targetState)`。
- **事件**：`dp-state-change`、`dp-toggle`、`dp-approve`、`dp-defer`。

## 和原版思路的取舍

- 未采用拟人头像或高饱和霓虹光效，改用纯几何双弧呼吸环与 `--dp-*` 主题语义令牌，确保换肤进任意产品工作区都不突兀。
- 把多角色交接日志压成三节点脉冲轨 + 单行角色回执，避免在角落小浮层里堆出长对话流。
