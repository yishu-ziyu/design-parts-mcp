# 句中开窗与弧形片墙（`<dp-snapcn-motion>`）

## 来源与许可

- 灵感帖：https://x.com/shadcnlabs/status/2115912766561398794（2026-12-31 只读查看）
- 上游仓库：https://github.com/shadcn-labs/snapcn ，提交 `757991e`
- 参考源文件：`registry/snap-cn/portal-intro/index.tsx`、`registry/snap-cn/reel-wall/index.tsx`
- 版权与许可：`Copyright (c) 2026 Sri Nath (snap-cn)` · **MIT**（2026-12-31 读仓库根目录 LICENSE 核实，全文见本目录 `LICENSE` 和组件文件头）
- 仓库里没有的 Pro 组件一律未看代码、未移植。

## 用法

```html
<script type="module" src="./component/dp-snapcn-motion.js"></script>
<dp-snapcn-motion scene="portal" lead="your launch video" trail="in code" heading="Introducing" brand="yourbrand"></dp-snapcn-motion>
<dp-snapcn-motion scene="wall">
  <video src="clip-1.mp4" muted></video>
  <img src="shot-2.jpg" alt="">
</dp-snapcn-motion>
```

属性：`scene`（portal / wall）、`speed`、`paused`、`frame`（停在指定帧）、`loop="false"`、`image`（开窗图）、`theme="dark"`、`reduced-motion`、`label`。方法：`replay()`。
主题变量：`--dp-surface --dp-ink --dp-font --dp-radius --dp-line --dp-accent --dp-wall-bg --dp-card --dp-overlay`。片墙按原组件固定为黑场，不随深浅色变。

## 改了什么

React / Remotion 改为单文件原生 Web Component；时间表、几何和缓动沿用原值；文字改用 SVG 排版；增加停留后淡出的循环、暂停按钮、出屏暂停和减弱动效静帧。

## 和原版差距

- 帖子视频是四宫格，这里只做了开源仓库里能对上的下面两格（句中开窗、弧形片墙）。上面两格（拼贴换词、图标格阵）在开源部分没找到对应组件，没有做。
- 天空图和片墙画面是本库用 canvas 自绘的占位，原版是照片和真人短视频，质感和信息量明显更弱。换上自己的图片和视频后才接近原版观感。
- 标记和名字换成占位。字体不内嵌：本机有 Geist 或 Inter 就用，否则用系统字体，字宽会有细小差别。
- 原组件的子像素防抖叠字没有移植。
