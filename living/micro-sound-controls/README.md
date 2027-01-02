# 声画精工微控件（`<dp-micro-sound-controls>`）

## 来源与实现说明

- 参考来源：X 收藏 209（https://x.com/i/status/2131481100253835600，`ronda.gg` 带精密声音反馈的产品微交互合集）。
- 许可与原创声明：未复制任何外部源码、音频样本或图形资源。组件 DOM、CSS 令牌系统、24 齿棘轮刻度几何、磁阱迟滞物理、3D 机械翻盖、实时 Canvas 声波包络示波器及纯 Web Audio 零样本合成引擎全部为本库独立原创编写，零第三方依赖。

## 机制拆解

### 1. 棘轮刻度转盘（Ratchet Detent Dial）
- 24 等分圆形刻度（每齿 15°），每 6 齿（`00 / 06 / 12 / 18`）设为主刻度。
- 旋转拖拽按中心极角计算增量，也支持滚轮、步进按钮与键盘方向键。
- 每跨越一齿，对应外圈刻度亮起主题色并外扩微跳 160ms，旋钮主体叠短促阻尼微回弹，同时同帧触发高频短脉冲微响（主刻度附加双谐波饱满度，快速拨动时频率随角速度轻微上扬）。

### 2. 磁吸区间滑块（Magnetic Detent Slider）
- 量程 `-50` 至 `+50`，中点 `0` 处设置带迟滞阈值的物理磁阱：
  - 未吸附态进入 `|raw| <= 6` 立即触发磁吸归零，激发低频下沉落锁音（190Hz → 68Hz）叠加座底微击，并扩散一圈中点落锁环。
  - 已吸附态需拖离超过 `|raw| >= 8` 才挣脱磁阱，防中点边界反复抖动，并触发轻脆解锁上扫微响。
- 轨道从中心向左右双向填充，便于一眼识别正负偏移方向。

### 3. 机械翻盖确认键（Mechanical Flip-Cover Confirm Switch）
- 两段式防误触结构：
  1. **掀盖**：点击半透明棱纹保护盖（或聚焦后按 `Space` / `Enter`），盖体沿顶轴 3D 旋转 `104°` 掀起，同步投影位移并播放弹簧掀盖声；此时内层确认键解除 `inert` 进入武装态。
  2. **确认**：按下内层键帽触发 2.5px 实体下沉、触底键击叠加双音微鸣，计数加一并显示回执，1.15 秒后自动合盖归位（也可按 `Esc` 或点击翻盖立即取消合盖）。

### 4. 实时声波包络示波器与零样本合成引擎
- 顶部内嵌高清 `<canvas>` 示波器，每次操作即刻绘出 128 点解析声波与包络轮廓，并同步显示触发源、峰值主频（`kHz` / `Hz`）与包络时长（`ms`）。即使处于默认静音状态，也能直观看到声画毫秒级对齐。
- 纯 Web Audio API 零样本合成，支持 `brass`（精密黄铜）、`timber`（温润硬木）、`ceramic`（清脆陶瓷）三档材质音色。
- 默认静音，仅在用户显式开启声效后惰性创建 `AudioContext`；`disconnectedCallback` 完整关闭 `AudioContext`、取消全部 `rAF` 与定时器并清理事件监听，重挂后自动恢复且零重复绑定。

## 用法

```html
<script type="module" src="./dp-micro-sound-controls.js"></script>
<dp-micro-sound-controls timbre="brass" dial-value="6" slider-value="0"></dp-micro-sound-controls>
```

- 属性：`timbre="brass|timber|ceramic"`、`sound="off|on"`、`dial-value="0..23"`、`slider-value="-50..50"`、`theme="light|dark"`、`reduced-motion`
- 事件：`dp-dial`、`dp-slider`、`dp-cover`、`dp-confirm`、`dp-timbre`、`dp-sound`
- 方法：`stepDial(delta)`、`setSlider(val)`、`toggleCover(open?)`、`triggerConfirm()`、`setTimbre(id)`、`setSound(on)`、`replay()`

## 与参考的差异

- 原始演示为多组分散的独立微交互体验；本组件将最具代表性的三类触感（连续刻度棘轮、中点磁阱滑块、两段式机械翻盖确认）收纳进同一实验台，并新增了可视化声波包络示波器与三档零样本材质音色，使静音态与无障碍键盘用户也能完整理解声画反馈结构。
