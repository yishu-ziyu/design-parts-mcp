# 多屏全景微缩地图（`<dp-page-atlas-minimap>`）

## 来源与许可

- 设计灵感：源于 Page Atlas 多屏全景鸟瞰微缩地图方法论（将多页真实界面与有向状态流放进同一可缩放空间）。
- 许可：本目录下全部源码、矢量微缩界面、贝塞尔粒子引擎与示例文案均为原创零依赖实现，MIT 许可。

## 机制拆解

1. **统一世界坐标与弹簧相机**：
   - 6 张微缩真界面（入口页、配置弹层、加载态、结果工作台、异常空状态、导出回执）与 9 条有向三次贝塞尔连线共享同一逻辑坐标系（流式全景 `1060×580` / 紧凑棋盘 `840×560`）。
   - `ResizeObserver` 按容器实时宽高计算全景适配倍率；拖拽平移、滚轮缩放、点击聚焦和回全景共用同一套可打断弹簧相机（`stiffness = 148, damping = 24`），静止误差低于 `0.05` 自动停帧。
2. **有向三次贝塞尔路径与实时粒子流**：
   - 每条连线由精确三次贝塞尔曲线 `B(t)` 绘制，末端箭头根据切线方向旋转，触发条件胶囊落在中点 `B(0.5)`。
   - 悬停连线或触发胶囊时，粒子沿曲线加速流动并联动高亮起止两屏；切换「全部路径 / 正常主路径 / 异常兜底路径」时，非当前分支自动柔和退隐。
3. **单屏放大与内部控件状态检视**：
   - 点击任意微缩屏平滑推近放大至中心检视，底栏同步展开该屏内置的 3 种内部控件状态（如入口筛选态、配置校验态、加载慢响应态、工作台批注态、超时/零命中兜底态、已复制回执态）以及出边直跳按钮。
   - 右下角内置微缩雷达框实时投影当前相机视口，点击雷达即可快速定位。
4. **深浅色与外部主题换肤**：
   - 全量消费 `--dp-surface`、`--dp-surface-subtle`、`--dp-ink`、`--dp-muted`、`--dp-accent`、`--dp-line`、`--dp-radius`、`--dp-font` 八枚主题令牌，6 张矢量微缩界面随宿主主题同步换肤。

## 用法

```html
<script type="module" src="./component/dp-page-atlas-minimap.js"></script>
<dp-page-atlas-minimap path="all" layout="flow"></dp-page-atlas-minimap>
```

- **属性**：
  - `path`: `"all" | "happy" | "error"`（默认 `"all"`）
  - `layout`: `"flow" | "compact"`（默认 `"flow"`）
  - `focus`: `"" | "entry" | "config" | "loading" | "workbench" | "fallback" | "receipt"`
  - `theme`: `"light" | "dark"`
  - `reduced-motion`: 布尔属性，关闭弹簧补间与流动粒子
- **方法**：`focusScreen(id)`、`resetOverview()`、`setPath(mode)`、`zoomBy(factor)`、`step(delta)`、`replay()`
- **事件**：`dp-focus`、`dp-path`、`dp-edge-hover`、`dp-state`

## 和静态流程图的差距与边界

- 当前内置 6 屏 9 线的完整业务闭环样板，聚焦表达「主路径 + 异常兜底 + 内部控件态」联动；如需接入更大规模自定义页面树，可通过扩展组件内 `SCREENS` / `EDGES` 配置复用同一相机与粒子层。
