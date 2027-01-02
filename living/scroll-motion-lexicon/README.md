# 滚动动效术语五格对照（`<dp-scroll-motion-lexicon>`）

## 来源与许可

- 来源：X 收藏 209（https://x.com/i/status/2107443057805476100）里「滚动动效常用术语可视化对照」一条的选题启发，只取「把常混的滚动术语放在一起对照」这个主意和术语清单。看的日期：2027-01-02。
- 许可：没有取用任何代码或素材。五格画面、交互、文案、代码均由本库自写。

## 机制拆解

五格共用一个滚距 `S`（0–1000），每格视窗高 250、页高 1250，所以格内滚动条和顶部滑轨是同一个量。

| 术语 | 读法 | 回滚 | 停顿 |
| --- | --- | --- | --- |
| Parallax | `y = -S × rate`，远 0.15 / 中 0.4 / 近 1 | 原路退回 | 全部静止 |
| Pin / Sticky | `y = min(max(natural - S, top), end - S - h)`，S 在 148–778 内钉在距顶 12px | 区间内再次钉住，出区放开 | 钉在原处 |
| Scrub | `p = clamp((S - 250) / 550, 0, 1)`，位移、旋转、缩放、透明度都是 p 的函数 | 倒放 | 冻结当前帧 |
| Trigger Reveal | 卡片越过视窗 75% 处的线时加一次 class，520ms 时钟动画自己播完 | 不收回，越线次数会涨、播放次数不涨 | 动画自己播完 |
| Scroll Snap | 滚动时 `D = S`；停手 170ms 后 `D = round(S / 250) × 250`，380ms 缓出滑过去 | 松手后吸到最近停靠点 | 自己滑到停靠点 |

要点：前两种和 Scrub 是「位置函数」，给同样的滚距永远得到同样的画面；Reveal 和 Snap 是「事件」，带着自己的状态或时钟，所以同一个滚距在不同历史下画面不同。这正是需求里最容易说混的地方。

## 输入

- 顶部滑轨（原生 range），五条泳道标出每个术语的作用区间，游标随滚距移动。
- 任一格：滚轮、鼠标拖动、方向键 ±60、PageUp/PageDown ±250、Home/End、拖格内右侧滚动条（触屏也可）。触屏在格内竖向划动保留给页面滚动，需要时用滑轨或格内滚动条。
- 「演示」按钮：前进 → 停顿 → 前进 → 停顿 → 回滚 → 停顿。

## 用法

```html
<script type="module" src="./component/dp-scroll-motion-lexicon.js"></script>
<dp-scroll-motion-lexicon term="pin" depth="normal"></dp-scroll-motion-lexicon>
```

属性：`term`（parallax / pin / scrub / reveal / snap，决定下方定义卡）、`depth`（soft / normal / deep，视差层速差）、`theme="dark"`、`reduced-motion`。
方法：`play()`、`reset(to)`、`replay()`。事件：`dp-lexicon-term`，`detail.term`。
主题变量：`--dp-surface` `--dp-surface-subtle` `--dp-ink` `--dp-muted` `--dp-accent` `--dp-line` `--dp-radius` `--dp-font`。

## 和真实页面的差距

- 五格里的「页面」是微缩示意，不是真的滚动容器；真实页面的 Pin 用 `position: sticky` 或滚动库，Scrub 用 `animation-timeline: scroll()`，Reveal 用 `IntersectionObserver`，Snap 用 `scroll-snap-type`。卡片里只给了关键几行。
- Snap 格的吸附是按停手 170ms 推断「松手」，真实浏览器里松手由滚动结束事件决定，惯性滚动会更晚。
- 没有覆盖惯性、弹性回弹、无限滚动、横向滚动等术语。
