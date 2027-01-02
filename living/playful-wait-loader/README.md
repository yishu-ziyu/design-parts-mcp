# 温暖趣味等待动画（`<dp-playful-wait-loader>`）

## 来源与许可说明

- 灵感参考：X 收藏「把无聊界面做有趣 05：温暖趣味等待动画」（https://x.com/i/status/2119920469394506155）。
- 许可与原创声明：原帖无公开源码与素材许可；本零件的 4 种纯 SVG 矢量造型、动画数学方程、三阶段节奏机、无障碍实现与中文微叙事文案均为独立原创自写，零第三方依赖、零外置图片。

## 机制拆解

### 1. 四种克制而温暖的微叙事（80×80 逻辑矢量视口）

| 风格 | 视觉与运动机制 | 适合语境 |
|------|----------------|----------|
| **书页轻翻 (`pages`)** | 两张活页半周期错峰，以 `tipX = 40 + cos(s·π)·22`、`lift = sin(s·π)·12.5` 绘出 3D 翻页拱弧；越过中线自动切换背面浅灰并投射滑动柔影，底端暖色书签轻摆 | 资料检索、内容梳理、文档整理 |
| **沙漏微粒 (`hourglass`)** | 4.0s 完整周期：前 76% 上部细沙按球体轮廓平滑下落，中腰 5 粒微沙以二次加速与微幅水平飘移落向升起的沙丘；后 24% 以五次缓动完成 180° 翻转并轻浮 2.6u | 较长等待、批处理、结果沉淀 |
| **折纸呼吸 (`origami`)** | 四片双面菱形折纸以 `0.65rad` 相位差依次呼吸舒展，亮面与折影面明暗对比配 ±11° 轻柔起伏；临近完成时四瓣同步收口对齐 | 创意工具、整理排版、轻量化任务 |
| **星轨跃点 (`orbit`)** | ±28° 双倾角椭圆轨道，三枚星点按 `θ = base + 0.26·sin(base)` 形成近交点轻快、远端点从容的节奏，自带 3 级渐隐尾迹与景深半径变化 | 远端同步、多源汇聚、状态校准 |

### 2. 完整等待节奏与防跳动文案渐换

- **`waiting`（等待中）**：单一共享 `requestAnimationFrame` 驱动当前展示的 1 个或 4 个动画，每 2.4s 在定高视口内通过轻微上移与柔焦交叉淡化轮换微叙事文案，高度零抖动。
- **`finishing`（即将完成）**：图形自动进入收口过渡（书页落平、细沙排空停翻、折纸齐整、星轨向中心收拢），进度条推至 88%，文案切到收尾提示。
- **`done`（落定打钩）**：等待图形以 `scale(0.92)` 柔退，暖色完成徽章展开并用 `stroke-dashoffset` 逐笔绘出对勾与外扩轻光环，同时定格本次耗时读数。

### 3. 双版式、双尺寸与减弱动效

- **版式 (`layout`)**：`single`（单态居中大舞台 + 阶段轨 + 底部键盘可切换 tablist）与 `compare`（四态并排选型网格，同步联动演练完整节奏）。
- **尺寸 (`size`)**：`standard`（84×84px 独立卡片舞台）与 `compact`（34×34px 行内胶囊形态，直接预览嵌在按钮、顶栏或通知条中的真实体量）。
- **纯净嵌入**：传入 `controls="none"` 即可隐藏演示工具条，仅保留轻量加载器本体。
- **减弱动效 (`reduced-motion` / `prefers-reduced-motion: reduce`)**：彻底停止 `rAF` 逐帧运算，锁定为四种图形最舒展平衡的静帧并附加 2.6s 柔和透明度脉冲（`1 ↔ 0.66`），完成态瞬时亮出对勾。

## 用法

```html
<script type="module" src="./component/dp-playful-wait-loader.js"></script>

<!-- 完整选型与演练舞台 -->
<dp-playful-wait-loader variant="pages" layout="single" size="standard"></dp-playful-wait-loader>

<!-- 业务页面内直接嵌入的紧凑加载胶囊 -->
<dp-playful-wait-loader variant="hourglass" size="compact" controls="none" label="正在同步笔记…"></dp-playful-wait-loader>
```

- **属性**：`variant`（`pages` / `hourglass` / `origami` / `orbit`）、`layout`（`single` / `compare`）、`size`（`standard` / `compact`）、`phase`（`waiting` / `finishing` / `done`）、`controls`（设 `none` 隐藏控制栏）、`label`（覆写等待主文案）、`theme`（`light` / `dark`）、`reduced-motion`。
- **方法**：`setVariant(v)`、`setPhase(p)`、`setLayout(l)`、`setSize(s)`、`playCycle()`、`stopCycle()`、`replay()`。
- **事件**：`dp-variant-change`、`dp-phase-change`、`dp-layout-change`、`dp-size-change`、`dp-cycle-done`。

## 和参考灵感的差距

- 参考帖子以概念动效演示为主；本组件将其收敛为四套结构统一的纯矢量微叙事，并补齐了深浅双主题、`--dp-*` 宿主换肤、单/四态对照、紧凑胶囊尺寸、键盘无障碍与减弱动效静帧脉冲，方便直接落进生产界面。
