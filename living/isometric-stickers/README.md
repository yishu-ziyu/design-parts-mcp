# 等距动画贴纸（`<dp-isometric-sticker>`）

10 枚用 canvas 画出来的等距厚片贴纸：奖杯、金币、礼物盒、爱心、铃铛、信箱、放大镜、云朵、纸飞机、聊天机器人。可做空状态卡片或奖励徽章。没有图片和字体资源。

## 来源与许可

- 原帖：https://x.com/KelvinAdithya/status/2114788369754628272
- 上游仓库：`kelvinkn17/skills`（https://github.com/kelvinkn17/skills），`skills/fun-isometric/kit/` 的 `fun.ts`、`motions.ts`、`icons.ts`
- 许可：MIT，`Copyright (c) 2026 kelvinkn17`。全文见本目录 `LICENSE` 和组件文件头，复制组件时请一起保留。
- 核验：2026-12-31 读取仓库根目录 LICENSE。
- 原帖注明视觉风格受 Slush 钱包启发；本件只取上述 MIT 代码，不含任何品牌标识、插画文件、字体或原帖文案。

## 改了什么

1. 绘制引擎、动效预设和 10 个图标定义从 TypeScript 去掉类型后并入单个文件，只保留用得到的部分。
2. 播放器和组件层重写：零依赖 Web Component、空状态卡片、`bare` 徽章、`locked` 未解锁、点按重播、离屏暂停、减弱动效。
3. 中文默认文案为本库自写。

## 用法

```html
<script type="module" src="./dp-isometric-sticker.js"></script>
<dp-isometric-sticker name="mailbox" action="写一封信"></dp-isometric-sticker>
<dp-isometric-sticker name="trophy" variant="bare" locked size="96"></dp-isometric-sticker>
```

属性：`name`、`variant="bare"`、`palette`（riso / candy / matcha / sunset / clay / aqua / accent）、`heading`、`desc`、`action`（空串则不显示按钮）、`size`（画框最大像素）、`play="once"`、`locked`、`theme="dark"`、`reduced-motion`。事件：`dp-action`、`dp-replay`。

## 和原版的差距

- 上游图标集约 24 个，这里只收 10 个。笔、手机、电池、耳机等未收，需要时可从上游补。
- 上游是让 Claude 按一句话新画图标的技能；本件只提供画好的成品，不含生成流程。
- 不含上游按任意品牌色推导整套配色的 OKLCH 工具；`accent` 配色只换主体色和深色部位。
- 原帖第二段视频的引导页轮播版式没有复刻。
- 深色模式是本库的处理：卡片变暗，画框保持纸色，保证黑描边清楚。
- 默认持续循环。放在需要长时间阅读的页面时建议加 `play="once"`。
