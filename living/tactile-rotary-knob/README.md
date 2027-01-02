# 工业硬件触感旋钮与机械拨杆控制舱（`<dp-tactile-rotary-knob>`）

## 来源与许可

- 参考来源：X 收藏 209（`https://x.com/i/status/2120596265171873958` · `kosta.fyi/skills/tactile-design` 触感质感设计思路）。
- 许可与原创声明：仅吸收其中关于工业触感材质、金属定向光泽与物理阻尼反馈的设计思路；本目录中的原生 Web Component 代码、棘轮卡位/粘滞阻尼物理模型、25 颗微发光 LED 刻度环、金属护桥防误触拨杆结构与纯 Web Audio 合成机械音均为本库独立原创实现，零外部依赖。

## 机制拆解

1. **分层圆锥拉丝金属旋钮**：
   - 外裙采用 72 齿 `repeating-conic-gradient` 滚花并随角度旋转；顶面采用静止的 `conic-gradient` 各向异性拉丝蝴蝶光与同心微沟槽，顶部雕刻指示槽单独随角度旋转，保证转动时环境顶光方向真实不穿帮。
   - 底部 cast shadow 独立静止层，拖拽按下时略微收紧投影，提供实在的按握反馈。
2. **25 颗微发光 LED 刻度环与双轨操控**：
   - 沿 270°（`-135°` 至 `+135°`）等距排布 25 颗凹陷微透镜 LED 点，跟随当前有效值顺序点亮，末端焦点 LED 叠加外晕；拨杆切至 `STBY` 时柔和退为低功耗待机微光。
   - 指针落在金属帽内走上下 + 切向阻尼拖动（按住 `Shift` 进入 0.25× 精细微调），落在外圈 LED 环自动切为圆周角度直指追踪，同时支持点击任意 LED 跳位、滚轮微调、方向键步进与双击复位标称点。
3. **无极阻尼 vs 12 档清脆齿感卡位**：
   - **无极阻尼（`feel="smooth"`）**：通过指数粘滞衰减平滑追踪目标值，模拟硅油阻尼电位器的顺滑厚重感。
   - **12 档卡位（`feel="detent"`）**：在未越过 `0.54` 步距迟滞阈值前，旋钮沿拖动方向做 `tanh` 弹性微倾模拟棘轮阻力；一旦越过阈值即清脆吸附进下一齿位，并叠加阻尼谐振弹簧微过冲（`k=620, c=36`）与可选合成棘轮声。
4. **金属护桥锁扣防误触拨杆与等宽液晶屏**：
   - 右下角配带 3D 顶部铰链的金属护桥锁扣；护桥闭合时拨杆锁定，直接点击会触发护桥轻抖并播报解锁提示；抬起护桥后可切换 `LIVE / STBY`。
   - 右上角等宽液晶屏实时呈现所选通道（线性增益 `dB`、对数滤波 `Hz`、百分比驱动 `%`）、16 段水平电平条、实时转角与点亮 LED 数。

## 用法

```html
<script type="module" src="./component/dp-tactile-rotary-knob.js"></script>
<dp-tactile-rotary-knob feel="detent" channel="gain" value="73" armed="true" guard="locked"></dp-tactile-rotary-knob>
```

- 属性：`feel`（`"detent" | "smooth"`）、`channel`（`"gain" | "filter" | "drive"`）、`value`（`"0"`–`"100"`）、`armed`（`"true" | "false"`）、`guard`（`"locked" | "open"`）、`lang`（`"zh" | "en"`）、`theme="dark"`、`reduced-motion`。
- 主题变量：完整消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font`。
- 事件：`dp-change`、`dp-feel-change`、`dp-guard-change`、`dp-toggle-change`。
- 方法：`setValue(val)`、`setFeel(feel)`、`setChannel(channel)`、`setGuard(open)`、`setArmed(armed)`、`demoSweep()`。

## 和原版的差距

- 原参考为触感设计原则与材质规范说明，未提供成套独立 Web Component 实现；本零件将工业旋钮、25 颗微发光 LED 环、双物理手感引擎、三通道等宽液晶屏与带金属护桥锁扣的机械拨杆整合为一个零依赖自包含组件，同时全面支持浅深双主题、宿主 `--dp-*` 陌生换肤、完整键盘/读屏无障碍及 366px 窄屏响应式折行。
