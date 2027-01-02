# 形变操作栏（`<dp-expressive-morph-bar>`）

## 来源与许可

- 形态思路：Material 3 Expressive 的「连接按钮组」与形状形变；收藏 X 209 推荐的开源项目 https://github.com/lnkiai/m3e-canvas（MIT，用于在浏览器里画 M3E 界面并生成提示词）。
- 实现：只取机制思路，零依赖原生 Web Component，代码、图标、配色、文案全部原创自写，未复制任何源码或素材，因此不附带原仓库 LICENSE。

## 机制拆解

1. **圆角内聚**：一排按钮视作一块被切开的枕形。首尾按钮的外侧两角 = `4 × --dp-radius`（默认 24px），其余所有角 = `--dp-radius`（默认 6px）。
2. **按压挤邻居**：按下（指针或键盘 Enter / 空格）的按钮 flex 权重 ×1.42，相邻按钮被自动挤窄；四个角收到 1.6 倍缝圆角，变得更方。已点亮的按钮被按住时收到半高的 0.55 倍。
3. **点亮变胶囊**：点亮后四个角弹到「半高」，成饱满胶囊；`shape="petal"` 时变花瓣（一条对角大、另一条对角 0.16 倍高）。
4. **弹簧积分**：每个按钮的「宽度权重 + 四个圆角」共 5 个量各自用弹簧 `a = -k(x - 目标) - c·v` 逐帧推进（内部 240Hz 子步），所以有过冲、回弹，被再次点击时从当前速度接力，不会卡帧或跳变。
5. **三个场景**：媒体控制（播放键更宽且能换图标，上一首、下一首点一下短暂胶囊化 260ms 再弹回，循环为开关）、画布工具（单选）、格式切换（多选）。切换场景时按钮重建并从胶囊弹入。
6. **三档刚度**：柔 `k=150 c=9.5`、标准 `k=300 c=18`、利落 `k=620 c=25`。

## 用法

```html
<script type="module" src="./dp-expressive-morph-bar.js"></script>
<dp-expressive-morph-bar scene="canvas" stiffness="standard" shape="pill"></dp-expressive-morph-bar>
```

- 属性：`scene`（media / canvas / format）`stiffness`（soft / standard / snappy）`shape`（pill / petal）`lang`（zh / en）`theme="dark"` `reduced-motion`
- 方法：`activate(序号或 id)` 触发一次点击并带按压形变；`state` 读当前场景的开关快照
- 事件：`dp-change`（`detail`: `scene` `id` `on` `state`）、`dp-scene`
- 主题令牌：`--dp-surface`（外框）`--dp-surface-subtle`（按钮底）`--dp-ink` `--dp-muted` `--dp-accent`（点亮色）`--dp-line` `--dp-radius`（圆角基数）`--dp-font`；可选 `--dp-on-accent`
- 键盘：方向键、Home、End 移动，Enter / 空格触发；`prefers-reduced-motion` 或 `reduced-motion` 属性下形状直接到位。

## 和原版的差距

- 原版是画布编辑器里的整套 M3E 界面草图工具；这里只做其中「连接按钮组形变」一个零件。
- 没有做 M3E 的 35 种形状库，激活轮廓只提供胶囊与花瓣两种。
- 图标为自绘线稿，不是 Material Symbols。
