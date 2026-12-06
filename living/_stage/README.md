# 设计零件组件与舞台规范（V3）

> 2026-12-06 升级版：每个上墙零件均遵循统一 `--dp-*` 主题令牌契约、零运行时业务假数据边界、完整 `part.json` 精修文档与零依赖 Chrome CDP 自动质检（`npm run audit:components -- --render`）。完成后统一运行 `DESIGN_PARTS_LOG=off design-parts build`。

## 1. 统一 `--dp-*` 公开主题令牌契约

所有有视觉输出的 `<dp-*>` 组件通过 `var(--dp-xxx, <默认值>)` 消费自身实际渲染到的视觉角色（纯动画容器如 `dp-collapsible-item` 显式标为 `headless`，不强塞假视觉样式）：

| 类别 | 变量名 | 浅色默认值 | 深色默认值（`:host([theme="dark"])`） |
|---|---|---|---|
| 字体 | `--dp-font` / `--dp-mono` | Inter 无衬线 / Geist Mono | 同浅色 |
| 表面 | `--dp-surface` / `--dp-surface-subtle` | `#ffffff` / `rgba(23, 24, 26, .045)` | `#1c1d21` / `rgba(255, 255, 255, .07)` |
| 文字 | `--dp-ink` / `--dp-ink-2` / `--dp-muted` | `#17181a` / `#3d3d3a` / `#787874` | `#f2f2f0` / `#c8c8c2` / `#92928c` |
| 边线与圆角 | `--dp-line` / `--dp-radius` | `rgba(23, 24, 26, .10)` / 组件主圆角 | `rgba(255, 255, 255, .11)` / 同浅色 |
| 强调色 | `--dp-accent` / `--dp-accent-soft` | `#2558e8` / `rgba(37, 88, 232, .10)` | `#5b8cff` / `rgba(91, 140, 255, .16)` |
| 语义回退（按需） | `--dp-success` / `--dp-danger` | `#1f7a4c` / `#c93b2b` | `#4ec283` / `#f06a5c` |

- 保留既有组件专属动效/尺寸变量（如 `--seg-dur`、`--ac-dur`、`--pf-scale`）与 `part.json` `attrMap` 向后兼容。
- 特色视觉风格组件（如 `someday#sheet` 的暖纸感）默认遵循统一 `--dp-*` 令牌，原有风格作为显式主题预设或由 `stage/*.html` 覆写展示。

## 2. 独立组件规范（`living/<note>/component/dp-<name>.js`）

- **单文件零依赖 ES 模块**：样式、模板与逻辑写进同一个 `.js` 文件，末尾用 `if (!customElements.get("dp-...")) customElements.define(...)` 安全注册。多文件本地工具标本（如 `compress-images#compressor`）在 `part.json` 中诚实标注 `component: null` 与模块清单。
- **零运行时业务假数据**：严禁在组件运行时 JS 中硬编码演示业务数据、虚构人名或写死表单内容；业务数据全部由 `stage/*.html` 通过属性、JS 属性或 `<slot>` 注入，空配置时展示清晰空态或中性占位。允许保留可覆写的通用按钮词与无障碍标签。
- **Shadow DOM 与浅/深双主题**：使用 `attachShadow({ mode: "open" })`，禁止依赖 `:host-context()`；全部通过 `:host([theme="dark"])` 与 `--dp-*` 令牌完整适配深色模式。

## 3. 交互、悬停与无障碍硬门槛

- **严禁 `transition: all`、`scale(0)` 进场与 `ease-in` 界面动效**。
- **精确指针悬停隔离**：所有 `:hover` 规则必须包裹在 `@media (hover: hover) and (pointer: fine)` 中，避免触屏粘滞悬停。
- **手势与可打断**：拖拽调用 `setPointerCapture`，越界给阻尼，松手按速度投影停靠且回弹中途可打断；收起态不可见内容（如 `dp-collapsible-item`）必须设置 `inert` 与 `aria-hidden="true"`。
- **减弱动效**：同时支持 `@media (prefers-reduced-motion: reduce)` 与 `reduced-motion` 属性，去位移/缩放但保留状态与信息可读。
- **尺寸适配**：在桌面宽（1440px）与窄屏宽（366px）、浅/深双模式下 0 水平溢出、0 意外裁切。

## 4. `part.json` 与舞台页规范

- 保留原有锚点顶层 `how` / `fit` / `aliases` 以保护检索评测基线。
- 全部上墙条目必须具备：
  - 锚点顶层：`states`（非空数组）、`a11y`（非空对象）。
  - `stage` 下：`blurb`、`pitch`、`contrast.naive`、`contrast.better`、`tryIt`、`formula`、`principles`、`scenarios`、`supportsDark: true`。
- 舞台页通过 `stage.on(...)`、`stage.onTheme(...)`、`stage.onReplay(...)` 接通调参与演示数据注入。

## 5. 自动准入质检

新增或改动组件后必须通过：

```bash
npm run audit:components -- --render
DESIGN_PARTS_LOG=off design-parts build
npm test
```

## 6. 新增组件入库清单（开源移植 & 视觉分析还原）

所有新增组件放在独立的 `living/<slug>/` 目录，固定包含 5 个文件：`index.html`（跳转至 `stage/<anchor>.html`）、`README.md`、`component/dp-<name>.js`、`stage/<anchor>.html`、`part.json`。

- **唯一分类声明**：新组件仅在 `part.json` 的 `stage.problem` 声明分类（如 `"AI 交互"`），不往 `server/library.js` 的旧兜底表追加重复项。
- **双处索引与质检登记**：同时登记到 `living/INDEX.md`（`## 发明` 表 + 对应零件家族小节）与 `scripts/audit-components.mjs` 的 `VISUAL_ROLES`。
- **结构硬契约**：`controls` 至少含 1 个 `type: "select"`；`stage.verbs` 仅取自 `["悬停","按压","拖动","滑动","输入","选择","加载","转场"]`；收起态/紧凑态组件在初始渲染态就必须可见 `--dp-surface` 与 `--dp-ink` 对应节点。
- **路径 A · 开源移植件**：剥离 React / Tailwind / 第三方依赖重写为单文件零依赖 `<dp-*>`；在组件文件顶部保留 3 行版权与修改说明注释（满足 Apache-2.0 第 4(b) 条与 MIT 要求），并在 `README.md` 与 `part.json` `credit` 写明上游仓库 URL、源文件路径与许可证。
- **路径 B · 视觉分析还原件**：绝不复制闭源源码或原作者品牌素材；开工前在 `README.md` 写明 5 项拆解记录（状态机、尺寸字阶圆角、动效时长与缓动参数、边界态、可学与不学），再独立编写组件并逐态校准。
