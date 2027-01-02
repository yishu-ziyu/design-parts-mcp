# 动态 SVG 头像（`<dp-animated-svg-avatar>`）

## 来源与许可

- **灵感来源**：`https://bloub.vercel.app/`（书签收录的「animated SVG avatar」有机动态角色头像概念）。
- **原创声明**：未读取或复制其源码、造型、配色与素材。水滴、云团、方糖三种几何造型、24 点闭合样条变形算法、多层弹簧视差参数、五种情绪状态机与全部代码均为本库原创自写，零依赖，随本仓库许可分发。

## 机制拆解

1. **统一拓扑的 24 点闭合样条**：水滴、云团、方糖都从顶部 12 点钟方向出发、顺时针等角采样 24 个轮廓点，渲染时通过闭合 Catmull-Rom 转为三次贝塞尔路径。切换造型时 24 个点各自用弹簧（`k=130, ζ=0.55`）追新坐标，轮廓连续变形。
2. **四层弹簧视差**：指针坐标按 `1.25d / (d + 0.4w)` 渐近映射到 `[-1, 1]`，背景（`k=42`）、身体（`k=86`）、面部（`k=150`）、眼睛（`k=320`）以递增刚度追随同一视线目标，形成自然的先后滞后与立体透视（远侧眼睛轻微缩小、面部随偏角轻度透视压缩）。
3. **五种情绪状态机**：`idle`（待命呼吸与自然随机眨眼，20% 概率连眨两下）、`listen`（侧倾 8°、瞳孔放大、朝向侧出现声波弧）、`speak`（随机音节节奏驱动口腔开合与身体微起伏）、`think`（视线锁定右上方、偏嘴、头顶浮起渐大气泡点）、`happy`（眼睛淡入上弧线、大笑露舌、腮红加深并弹出火花）。全部只改弹簧目标值，切换随时可打断。
4. **点击打招呼与生命周期清理**：点击或按 `Enter`/`Space` 触发先蓄力压扁（`scaleY 0.86`）、110ms 后弹跳并向 24 个轮廓点注入果冻涟漪，同时切入 1.5s 开心态。`connectedCallback` 防重入绑定，`disconnectedCallback` 中止 `AbortController`、断开 `IntersectionObserver` 并取消归零 `requestAnimationFrame`，卸载重挂无泄漏、无白屏。
5. **可学与不学**：学习「用连续物理弹簧代替硬切关键帧、用角色表情代替冷冰冰的文字状态」；不照搬固定品牌卡通形象或硬编码配色，全部表面/墨色/强调色均经 `--dp-*` 语义令牌推导。

## 用法

```html
<script type="module" src="component/dp-animated-svg-avatar.js"></script>
<dp-animated-svg-avatar shape="drop" mood="idle" name="小精灵"></dp-animated-svg-avatar>
```

- **属性**：`shape`（`drop | cloud | cube`）、`mood`（`idle | listen | speak | think | happy`）、`follow`（`window | self | off`）、`name`、`lang`（`zh | en`）、`hide-label`、`theme="dark"`、`reduced-motion`。
- **JS 属性与方法**：`labels`（覆写情绪标签文本）、`greet()`、`blink()`、`lookAt(clientX, clientY)`、`releaseLook()`。
- **事件**：`dp-mood`（`detail: { mood, previous }`）、`dp-greet`。
- **主题令牌**：消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font`。
