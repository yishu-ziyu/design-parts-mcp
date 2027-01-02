# 拟物按压按钮（`<dp-skeuo-buttons>`）

## 来源与许可

- 参考来源：[@Kubai087](https://vibedesign.tips/001-skeuomorphic-buttons/) · Vibe Design Tips #001（Skeuomorphic buttons）。
- 许可与原创声明：仅吸收其中的五层顶光材质模型、按压光影反转思路与按字号比例缩放公式；本目录中的 Web Component 代码、SVG 图标、示例文案与「拟物 5 层 / 扁平对照」演示界面均为本库独立原创编写。

## 机制拆解

1. **五层统一材质槽位**：所有填充型按钮（主按钮、次按钮、危险按钮、填充图标键帽）共用同一套五层结构，只替换各变体的色值令牌：
   - **面（Face）**：180° 线性渐变，顶部比底部亮 6–8%，建立正上方单一光源。
   - **边（Edge）**：1px 实线边框，比底面再沉一档，收住轮廓。
   - **顶高光（Top highlight）**：`inset 0 1u 0` 白光，直接写在按钮自身 `box-shadow` 内以严丝合缝贴合内圆角。
   - **底暗边（Bottom shade）**：`inset 0 -1u 0` 暗边，托出键帽厚度。
   - **双层外影（Dual drop shadow）**：紧贴底边的接触影（`0 1u 2u`）加柔和抬升影（`0 4u 10u -3u`）。
2. **平滑按压反光**：按下（`:active` 或键盘触发 `.is-pressed`）时，下沉 `translateY(1u)`、上下翻转渐变、外影塌缩、顶高光转为内压影 `inset 0 1u 2u`。静息态与按压态保持完全一致的 4 层 `box-shadow` 数量（用透明槽补位），防止过渡瞬间跳变。
3. **随字号等比缩放**：定义比例单位 `--u = fontSize / 14`（`md` 对应 14px / `1px`，`lg` 对应 16px / `1.142857px`），高度、内边距、圆角、下沉距离与全部阴影偏移同步缩放，大号按钮不会显得阴影发虚或单薄。
4. **扁平基线对照**：内置一键切换「拟物 5 层 / 扁平对照」开关及底部五层状态条，长按任意按钮可实时看到各层光影的激活与反转。

## 用法

```html
<script type="module" src="./component/dp-skeuo-buttons.js"></script>
<dp-skeuo-buttons mode="skeuo" size="md"></dp-skeuo-buttons>
```

- 属性：`mode`（`"skeuo" | "flat"`）、`size`（`"md" | "lg"`）、`lang`（`"zh" | "en"`）、`theme="dark"`、`reduced-motion`。
- 主题变量：完整消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font`。
- 事件：`dp-press`、`dp-mode-change`、`dp-size-change`。
- 方法：`setMode(mode)`、`setSize(size)`、`pulseVariant(variant)`。

## 和原版的差距

- 原文偏向纯中性灰五档（primary / secondary / tertiary / ghost / text）；本零件按实际基础控件库需求落地为主按钮、次按钮、幽灵、危险与图标键帽五类高频形态，并加入「扁平对照」开关与实时五层材质读数条，方便直接比较手感差异。
