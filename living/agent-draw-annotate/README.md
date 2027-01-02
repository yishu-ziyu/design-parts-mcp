# AI 白板回画标注（`<dp-agent-draw-annotate>`）

## 来源与实现说明

- 灵感来源：X 收藏 209 公开演示（`https://x.com/i/status/2123184382659928336`，`offpolicyinc.com/draw/mcp/` Agent 白板回画标注交互）。
- 许可与原创性：零依赖独立原创编写为原生 Web Component（ES Module + Shadow DOM），所有草图结构、手绘几何算法、诊断文案与交互逻辑均为原创实现，未复制外部源码或素材。

## 机制拆解

1. **人机同屏点阵白板**：使用响应式 SVG（`viewBox="0 0 680 356"`）绘制可交互界面架构草图，内置「定价页草图（`landing`）」与「工作台草图（`workspace`）」两套可切换样板。
2. **自由手绘圈选与区块匹配**：在画布上按下拖动时通过 Pointer Events 实时采集笔迹点，以二次贝塞尔中点平滑成有机手绘套索；松手后按包围盒与各界面区块的交集面积（或轻点落点）自动识别用户圈选对象，保留用户手绘圈并即时触发 AI 针对性回画。
3. **动态手绘 SVG 逐笔回画**：
   - 使用确定性微抖几何算法生成双笔手绘荧光框、二次贝塞尔挪移弯箭头、手绘双翼箭头及虚线折行示意。
   - 通过 `requestAnimationFrame` 驱动 `stroke-dashoffset` 与虚拟 AI 笔尖沿 `getPointAtLength()` 同步前进，单组标注错峰落笔，支持随时打断与重播。
4. **① ② ③ 双向联动高亮**：画布内的编号徽章与底栏诊断卡片完全双向绑定。指针悬停、键盘聚焦或点击任意一侧时，另一侧同步点亮并柔退其余标注（`opacity: 0.24`），降低多处批注同时呈现时的视觉噪音。
5. **换肤与无障碍**：全面消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font` 八项主题令牌；支持 `theme="dark"`、`reduced-motion` 与完整键盘快捷键（`1`–`3` / `R` / `C` / `Esc`）。

## 用法

```html
<script type="module" src="./component/dp-agent-draw-annotate.js"></script>
<dp-agent-draw-annotate preset="landing" ink="marker"></dp-agent-draw-annotate>
```

- 属性：`preset`（`landing` | `workspace`）、`ink`（`marker` | `blueprint` | `mono`）、`theme`（`light` | `dark`）、`reduced-motion`
- 方法：`ask(questionKey)`、`inspectRegion(regionKey)`、`replay()`、`clear()`、`focusAnnotation(id)`
- 事件：`dp-annotate`、`dp-stroke`、`dp-focus`、`dp-clear`

## 和原版演示的差距

- 本零件为前端单文件可交互原型，内置确定性手绘诊断数据，不依赖远端 MCP 服务或视觉大模型接口；实际接入产品时只需在 `dp-annotate` 或自定义手绘回调中替换后端返回的手绘坐标与诊断列表即可。
