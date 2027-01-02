# 图标小尺寸诚实度测试台（`<dp-icon-scale-honesty>`）

## 来源与许可

- 灵感：Paul Rand 的标志设计法则「缩小最诚实：标志和图标先看 16px，再看大图」。这里只取这条法则的思路，不涉及任何第三方代码或素材。
- 许可：示例图形（灯塔、相机、咖啡杯）、光栅化与统计代码、文案全部原创，随本库发布。

## 机制拆解

**真实光栅化**：每个格子是一块 canvas，backing 像素 = CSS 像素 × 设备像素比。同一组 `Path2D` 路径在 64 单位画布上定义，按当前像素尺寸直接重画，不是把一张大图缩小。所以屏幕上看到的就是用户设备上的真实结果。

**两个版本**

| | 细碎线稿 | 减笔版 |
| --- | --- | --- |
| 笔画 | 1.2 / 64 单位（16px 时 0.30px） | 128px 3、48px 4、24px 5、≤16px 8 单位（约 2px / 1.5px） |
| 细节 | 始终全画：砖缝、星点、波纹、刻度 | ≥48px 全细节；24px 去次要细节；≤16px 只留外轮廓 |
| 实心块 | 只描边 | 填实，内部细节用镂空 |
| 坐标 | 自由 | ≤16px 时吸附 4 单位网格（16px 下正好 1 像素），轮廓改用阶梯形 |

**档位**：`tier = n≥48 ? 2 : n≥24 ? 1 : 0`。每个笔画带最低档位 `t`，小尺寸专用的简化轮廓带 `max`。

**诚实度数据**：放大镜按 1× 逻辑像素光栅化 N×N，逐像素读 alpha。着墨像素（α>0.05）里，α 在 0.05 到 0.85 之间的算「糊灰」，≥0.85 的算「实心」。每行下方列出五个尺寸的糊灰占比，放大镜里用条形直接看。

**标签栏模拟**：16px 放进激活标签和固定标签，12px 放进窄标签。反白底时图标落在强调色小圆角方块上，相当于真实 Favicon 的底。

**眯眼测试**：给整组（格子加标签栏）套 `filter: blur(1–4px)`，模拟远看或视力模糊，只剩轮廓和明暗。

## 用法

```html
<script type="module" src="./dp-icon-scale-honesty.js"></script>
<dp-icon-scale-honesty subject="lighthouse" mode="compare" backdrop="light" loupe loupe-size="16"></dp-icon-scale-honesty>
```

属性：`subject`（lighthouse / camera / cup）`mode`（compare / fine / honest）`backdrop`（light / dark / invert）`loupe`（布尔）`loupe-size`（24 / 16 / 12）`squint`（布尔）`squint-level`（1 到 4）`theme="dark"` `reduced-motion`。

事件：`dp-change`，`detail` 含 `subject` `mode` `backdrop` `loupe` `loupeSize` `squint`。

换自己的标志：改组件里的 `SUBJECTS` 表，每条笔画是一个 `{ k, d, t, max, a }`，`d` 是 64 单位画布上的 SVG 路径。

主题令牌：`--dp-surface` `--dp-surface-subtle` `--dp-ink` `--dp-muted` `--dp-accent` `--dp-line` `--dp-radius` `--dp-font`。强调色同时用作「诚实版」标记与反白底的底色。

## 和原法则的差距

- 减笔规则是按这三枚示例图形手工定的，不是通用的自动简化算法。换自己的标志要自己标注每笔的档位。
- 糊灰占比衡量的是边缘是否对齐像素格，不等于「好看」或「辨识度」。最终仍要靠眼睛和眯眼测试判断。
- 12px 不在 4 单位网格上（每像素 5.33 单位），减笔版在这一档只能加粗，仍有一些灰边，这是诚实的结果而不是 bug。
