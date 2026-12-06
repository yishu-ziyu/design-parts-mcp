# 漂移柔边网格背景（`<dp-grid-background>`）

## 上游来源与许可

- **上游仓库**：`flohoeller/affectui`（https://github.com/flohoeller/affectui）
- **参考源文件**：`motion/grid-background.tsx`
- **原始版权与许可**：`Copyright (c) 2026 Florian Höller (adfects)` · **MIT**
- **核验记录**：2026-12-06 读取公开 MIT 仓库源文件，零依赖改写为原生 Web Component 并在衍生文件头保留版权与许可声明。

## 零依赖改造点

1. 剥离 React 依赖，重写为单文件零依赖原生 Web Component `component/dp-grid-background.js`。
2. 保留核心动效参数、缓动曲线与无障碍策略，接入 Studio 统一 `--dp-*` 主题变量。
3. 支持浅/深双主题、`prefers-reduced-motion` + `reduced-motion` 与 `@media (hover: hover) and (pointer: fine)` 悬停隔离。
