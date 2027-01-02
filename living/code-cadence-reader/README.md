# 代码化韵律阅读器（`<dp-code-cadence-reader>`）

## 来源与许可说明

- 灵感来源：X 收藏 `https://x.com/i/status/2128407735809290440`（codeshape 面向注意力友好的代码化韵律阅读版式理念）。
- 实现与许可：本组件全部源码、中英文从句分级解析器、语义色标规则与两篇技术说明样文均为本库原创编写，零外部依赖，未复制任何第三方代码或原文素材。

## 机制拆解

1. **三层逻辑从句树**：内置零依赖中英文从句切分器，识别段落主干论点（Depth 0）、条件/因果/转折/执行路径从句（Depth 1）及举例细则/深层后果（Depth 2），并做单步深度钳制（`depth <= prevDepth + 1`），保证左侧导轨线连续不断层。
2. **三种阅读视图一键对照**：
   - `prose`（普通段落）：还原原始密集段落形态，直观对照阅读负荷；点击句子仍同步记录焦点，切回分层模式无缝定位。
   - `cadence`（韵律分层）：代码式分级缩进 + 等宽行号 + 1px 纵向层级导轨 + 段落折叠 + 轻量语义色标。
   - `focus`（专注单句）：保留缩进骨架的同时将非焦点句压暗至 `0.27` 透明度（邻近句 `0.48`），配合左侧强调色竖条与进度条逐句推进。
3. **语义色标克制分层**：仅对逻辑连接词（强调色）、量化指标与阈值（等宽浅底胶囊）、关键技术词（轻底纹）及行内代码标识符做轻度区分，支持一键开关，并完整跟随外部 `--dp-*` 主题令牌实时换肤。
4. **键盘与无障碍**：阅读区获焦后支持 `↑` / `↓`（或 `J` / `K`）逐句移动、`Home` / `End` 跳首尾、`←` / `→` 折叠或展开当前段、`1` / `2` / `3` 切阅读模式，并通过 `aria-live="polite"` 播报当前位置与从句角色。

## 用法

```html
<script type="module" src="./component/dp-code-cadence-reader.js"></script>
<dp-code-cadence-reader mode="cadence" sample="zh" density="balanced" highlights="on"></dp-code-cadence-reader>
```

- 属性：`mode`（`prose` | `cadence` | `focus`）、`sample`（`zh` | `en`）、`density`（`compact` | `balanced` | `airy`）、`highlights`（`on` | `off`）、`theme="dark"`、`reduced-motion`。
- JS 属性：`reader.text = "..."` 可传入任意中英文长文实时转换，`reader.titleText = "..."` 自定义标题。
- 方法：`step(delta)`、`setMode(mode)`、`toggleAllFold()`、`reset()`。
- 事件：`dp-mode-change`、`dp-clause-focus`、`dp-fold-change`。

## 和原版理念的差异

- 在单文档代码化缩进的基础上，补齐了「普通段落 / 韵律分层 / 专注单句」三态实时对照、中英文双语真实技术样文、三档缩进密度与完整键盘逐句导览，便于直接嵌入设计系统与技术文档工具中复用。
