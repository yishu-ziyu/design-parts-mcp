# 目录关系星丛画布（`<dp-directory-constellation>`）

## 来源与许可

- 交互形态参考：X 收藏 209（https://x.com/i/status/2128191067959042546，`volund.design/releases` 目录可视化星丛画布）。
- 许可与原创声明：本零件仅借鉴「目录引力环 + 体积圆面积 + 一跳依赖星丛聚焦」的视觉与交互范式；全部 Web Component 源码、确定性力导向稳态排布引擎、Canvas 2D 绘制层、三套示例仓库图谱与文案均为本库独立原创编写（MIT 许可），零外部依赖。

## 机制拆解

1. **确定性力导向稳态目录星丛**：
   - 使用固定种子伪随机（Mulberry32）与三阶段求解：先按目录规模分配引力中心并做环间斥力排布，再以 160 步 Verlet 阻尼迭代叠加「目录中心引力 + 节点防重叠斥力 + 跨目录引用弹簧」，最后反算每圈目录真实质心与包裹半径并做 48 步洁净环间分离。
   - 节点圆半径遵循 `r = clamp(5.2 + sqrt(kb) * 2.75, 7.5, 22.5)`，使圆面积与模块体积直接成正比；并按逻辑、算法、样式、配置、文档五类着色。
2. **平滑居中聚焦与 18% 星尘退暗**：
   - 点击节点、搜索定位或从目录树选中模块时，指数阻尼相机平滑推进至该节点居中，并点亮其一跳「引用(出)」与「被引用(入)」双向贝塞尔弧线（配精准停靠圆缘的方向箭头与轻柔流光脉冲）。
   - 所有无关节点与目录环平滑退暗至 `alpha = 0.18`（18% 星尘）并隐藏杂乱文字，在保留全局方位参照的同时让一跳脉络清晰可见。
3. **自由拖拽平移、缩放与「星丛 / 树图对照」双模式**：
   - 支持画布 1:1 指针拖拽平移、围绕光标滚轮缩放及右下角 `+ / − / 复位 / 重排` 快捷控制。
   - 一键切换「星丛视图」与「树图对照」：宽屏左右分栏、窄屏（含 366px 移动端）上下堆叠，折叠/展开目录或点选条目与画布双向高亮聚焦，零横向溢出。
4. **完整生命周期与主题换肤**：
   - 全部事件绑定通过 `AbortController` 托管，卸载时彻底取消 `requestAnimationFrame` 与定时器并归零，重挂后自动恢复 `ResizeObserver`、调色板同步与画布重绘。
   - 全面消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font` 八项主题令牌，并通过 `MutationObserver` 实时将外部换肤同步进 Canvas 渲染。

## 用法

```html
<script type="module" src="./component/dp-directory-constellation.js"></script>

<dp-directory-constellation dataset="web-engine" mode="constellation"></dp-directory-constellation>
```

- 属性：`dataset`（`web-engine|design-tokens|audio-synth`）、`mode`（`constellation|split`）、`focus`（节点 id）、`theme="dark"`、`reduced-motion`。
- 事件：`dp-select`（`{ kind, id, path, imports, importedBy }`）、`dp-mode`（`{ mode }`）、`dp-dataset`（`{ dataset }`）。
- 方法：`focusNode(id)`、`focusDirectory(dirId)`、`resetView()`、`setMode(mode)`、`setDataset(name)`、`replay()`。

## 和原版的差距

- 原站点面向整套真实代码仓库发布日志的全屏分析界面；本零件将其凝练为可嵌入文档页与窄屏卡片的单文件零依赖组件，内置三套典型前端/音频/令牌仓库样本并补齐了「星丛 / 目录树折叠对照」双栏联动、类型筛选、搜索下拉与键盘无障碍路径。
