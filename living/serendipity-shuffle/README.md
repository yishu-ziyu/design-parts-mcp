# 灵感偶遇翻卡堆（`<dp-serendipity-shuffle>`）

## 来源与实现说明

- 参考来源：X 收藏 `https://x.com/i/status/2119820988569256396`（mymind Serendipity 随机翻卡灵感收藏体验）。
- 实现与许可：无公开源码或素材复用。全部交互逻辑、物理散落插值、矢量图示与 6 张原创灵感卡片文案均为零依赖原生 Web Component 原创自写。

## 机制拆解

**牌堆分层与散落感**：最多同时显示 4 层卡片（`depth = 0..3`），每张卡绑定独立微角度种子（`seedRot`），配合 `spread` 散落度档位（`organic` 自然散落 / `calm` 克制微倾 / `neat` 齐整叠放）形成有呼吸感的物理叠放。

**底层按拖距比例渐显上浮**：顶卡拖动时实时计算归一化进度 `p = clamp(hypot(dx, dy * 0.35) / 96, 0, 1)`，底层第 `d` 张卡在 `depth = d` 与 `depth = d - 1` 的位移、缩放、微倾角与不透明度之间线性插值，松手未达阈值则全堆同步回弹，过阈值或带速度甩出时顶卡沿惯性滑离、次卡无跳帧接位。

**克制的意向提示**：向右轻滑（保留）或向左轻滑（略过）仅在卡面顶栏居中空隙按拖距比例柔和显影小胶囊，并轻点亮对应操作按钮，不用刺眼红绿印章打断阅读。

**随机偶遇与回忆上一张**：
- 点击「随机偶遇」或按 `Space`：可见牌堆先错开微扇展（190ms），再 Fisher-Yates 洗牌并保证换出与当前不同的新顶卡，落回散落位。
- 点击「回忆上一张」或按 `Backspace` / `Z`：将最近一次保留或略过的卡片从其离场一侧柔滑拉回顶层，下方牌堆同步下沉一层，并准确恢复「已留」计数。

## 关键参数

| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| 提交距离阈值 | `96px` | 水平拖距超过阈值即提交保留/略过 |
| 甩出速度阈值 | `0.48 px/ms` | 拖距 `>= 28px` 且横向释放速度达标即可轻甩提交 |
| 顶卡跟随倾角 | `clamp(dx / 18, -14, 14) deg` | 随水平位移柔和偏转，受上限约束防失控 |
| 底层阶梯（organic） | `ty: 0 / 11 / 21 / 30px`，`scale: 1 / 0.96 / 0.92 / 0.88` | 配合每张卡独立微倾角与不透明度 `1 / 0.88 / 0.64 / 0.36` |
| 回弹曲线 | `340ms cubic-bezier(0.24, 1.2, 0.38, 1)` | 未达阈值释放时的轻过冲回正 |
| 离场与补位 | 离场 `320ms`，补位 `360ms cubic-bezier(0.22, 1, 0.36, 1)` | 可打断，连按不卡死 |

## 用法

```html
<script type="module" src="./component/dp-serendipity-shuffle.js"></script>
<dp-serendipity-shuffle spread="organic"></dp-serendipity-shuffle>
```

- 属性：`spread`（`organic` / `calm` / `neat`）、`cards`（自定义 JSON 卡片数组）、`theme="dark"`、`reduced-motion`。
- 方法：`keep()`、`pass()`、`shuffle()`、`recall()`、`reset()`、`replay()`。
- 事件：`dp-decide`（`{ action, card, keptCount, remaining }`）、`dp-shuffle`（`{ card, remaining }`）、`dp-recall`（`{ card, previousAction, keptCount, remaining }`）、`dp-complete`（`{ keptCards, total }`）。

## 和原版的差距

- 原版 mymind Serendipity 面向用户真实图片、网页剪藏与大画布沉浸回顾；本零件聚焦「轻静翻卡堆」核心手势与物理分层机制，内置 6 张纯代码原创色板、摘录与设计观察卡，不依赖外部图片或后端存储。
- 加入了「牌堆散落度」三档切换与单组件内完整键盘操作，方便在桌面与窄屏中直接验收手势手感与减弱动效退化。
