# 帮手光标（`<dp-carry-along>`）

点一下把东西拿在手上，卡片跟着指针走；双击放下，晃一晃丢掉。

## 上游来源与许可

- 上游仓库：https://github.com/Rrrima/fairy-cursor
- 原帖：https://x.com/rrrima_/status/2125682030352695607
- 许可：MIT，`Copyright (c) 2026 Rima Cao`（2026-12-31 打开仓库 LICENSE 核对，全文见本目录 `LICENSE`，组件文件头同样保留）
- 参考源文件：`sources/core/FollowMotion.swift`、`sources/core/ShakeDetector.swift`、`sources/app/FairyView.swift`、`sources/app/Follower.swift`、`site/index.html`
- 未使用：应用图标与标识、Barlow 字体、演示里的论文扫描页与插画、任何截图或视频帧、原作者文案。舞台页的插画、色卡和文字是本目录自写的。

名字里的 fairy 指「帮手」：上游和原帖里没有仙女角色，也没有粒子尾迹，所以这里也没有做。

## 用法

给能拿起的元素加 `data-carry`（可选 `data-label` 供读屏），能放下的地方加 `data-drop`。放下时目标收到 `dp-deliver`，内容怎么落由页面决定；`preventDefault()` 表示拒收；先把新元素放好再调 `detail.landOn(新元素)`，手上的卡片会飞到它的位置再交接，不调则缩进目标中央。`follow` 取 `lively`（默认）、`calm`、`close`。能力模块用 `el.use({ id, activate(host) })` 装，返回卸载函数。

## 和原版的差距

- 原版是 macOS 应用，跟着系统光标走遍所有应用；这里只在组件范围内。
- 原版拿的是系统截图；这里拿的是页面元素的副本，没有框选截图。画布（`<canvas>`）内容和依赖祖先选择器的样式在副本里可能丢失。
- 录屏、缩放跟随、画笔与荧光笔没有做。
- 便签只存在当前页面，不写 Markdown 文件，也不记来源。
- 原版的液态玻璃材质用描边、白边和暖色投影代替。
- 晃动丢弃只在鼠标与触控板上有；触屏用按钮代替。触屏未在真机验证。

## 本地预览

在仓库根目录起一个静态服务，打开 `living/carry-along/stage/cursor.html`。`?auto=0` 关掉开场演示，`?theme=dark` 看深色。
