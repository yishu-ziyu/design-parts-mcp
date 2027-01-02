# 手绘笔迹月历卡（`<dp-handdrawn-calendar-card>`）

## 来源与许可说明

- 灵感来源：https://x.com/i/status/2117795966032199885（Little Letter 暖纸手写笔迹月历与印章展示）。参考日期：2027-01-02。
- 许可与原创边界：原帖无公开代码与许可声明。本零件仅借鉴「暖纸质感 + 手绘数字 + 盖章留痕」的情绪构想，全部 0–9 手写/印刷单笔 SVG 字形、4 枚印章矢量图元、干墨滤镜、波浪格线算法、撕页动画与无障碍键盘逻辑均为独立原创编写，未复制任何源码、字体文件或素材。

## 拆解记录

1. **状态机**：
   - 笔迹态：`hand`（温暖手写体）↔ `print`（利落印刷体），切换时触发逐格描线重绘。
   - 印章盘选择：`star`（星芒·朱砂）/ `coffee`（咖啡·靛蓝）/ `leaf`（叶片·靛蓝）/ `ring`（红圈·朱砂）。
   - 单元格盖章：空白 → 悬停半透明预落影 → 点击盖章（随机微倾 + 压痕 + 轻震波纹）→ 再次点击同印章揭除（或换印章覆盖）。
   - 翻月转场：下月触发顶部锯齿撕口向右上掀离，上月触发新页从左上落位回正，快速连点自动结算旧页不叠影。

2. **尺寸、字阶与圆角**：
   - 卡片最大宽 `400px`（366px 移动视口自适应收窄无溢出），外框圆角 `var(--dp-radius, 14px)`，纸页圆角 `calc(var(--dp-radius, 14px) - 4px)`；
   - 顶部留白 `26px` 放置 8 枚金属活页环与虚线撕口；
   - 大号月份数字高 `40px`，年份与日期数字高 `16px`，星期栏 `13px`，印章按钮文字 `12px`；单元格最小高 `54px`。

3. **动效时长与缓动**：
   - 盖章落墨：`360ms cubic-bezier(0.2, 0.9, 0.3, 1.15)`，从 `scale(1.5)` 压至 `0.92` 回弹至 `1`；墨色 `520ms ease-out` 沉入，纸面压痕延迟 `110ms` 以 `420ms ease-out` 浮现；
   - 单元格按压轻震：`240ms cubic-bezier(0.3, 0.7, 0.3, 1)`，配合 `480ms` 淡圈波纹；
   - 撕页下月：`560ms cubic-bezier(0.5, 0.05, 0.75, 0.4)`；落页上月：`520ms cubic-bezier(0.2, 0.8, 0.25, 1)`；
   - 笔迹切换重写：单路径 `520ms`，逐格错开 `16ms`。

4. **边界态与响应式**：
   - 28/29/30/31 天月份与周一/周日起始均保持 6 行稳定网格，翻月卡片高度不跳动；
   - 跨月键盘方向键移动与 PageUp/PageDown 自动切月并保持焦点落在目标日期（如 31 日切到 2 月自动收住到 28/29 日）；
   - 重挂（`disconnectedCallback` → `connectedCallback`）彻底释放 `ResizeObserver`、定时器与 rAF，重新挂载自动重建纸页与格线；
   - 深色模式切换为暖炭纸面并把印章混合模式切回 `normal` 保持清晰对比；减弱动效模式禁用全部位移动画与描线。

5. **可学与不学**：
   - 可学：克制的随机扰动（固定种子保证静态日期不乱跳，盖章按次给微倾抖动）、压痕双层微偏模拟真实凹印、感性外观与严格 ARIA grid 兼得。
   - 不学：硬编码假日程文本或依赖外部手写字体文件（本组件内置 SVG 笔迹，离线与任意系统皆一致呈现）。

## 用法

```html
<script type="module" src="./dp-handdrawn-calendar-card.js"></script>
<dp-handdrawn-calendar-card month="2027-01" writing="hand" stamp="star"></dp-handdrawn-calendar-card>
```

- 属性：`month`（`YYYY-MM`）、`writing`（`hand` | `print`）、`stamp`（`star` | `coffee` | `leaf` | `ring`）、`lang`（`zh` | `en`）、`week-start`（`0` | `1`）、`today`（`YYYY-MM-DD`）、`theme="dark"`、`reduced-motion`。
- JS 属性与方法：`el.stamps`（读写 `{ "YYYY-MM-DD": "star" }`）、`el.next()`、`el.prev()`、`el.goto("2027-03")`、`el.stampDate("2027-01-18", "coffee")`、`el.clearMonth()`。
- 事件：`dp-stamp`、`dp-month`、`dp-select`、`dp-writing`。

## 和原版的差距

- 原帖为静态/视频概念展示，没有公开交互细节与印刷体对照开关；本实现补齐了手写/印刷双笔迹实时重绘对照、4 枚可统计印章、撕页翻月、深色暖炭主题以及完整键盘与读屏无障碍支持。
