# 带置信度建议卡（`<dp-smart-recommendation>`）

## 上游来源与许可

- **上游仓库**：`flohoeller/affectui`（https://github.com/flohoeller/affectui）
- **参考源文件**：`components/smart-recommendation.tsx`
- **原始版权与许可**：`Copyright (c) 2026 Florian Höller (adfects)` · **MIT**
- **核验记录**：2026-12-06 读取公开 MIT 仓库源文件，零依赖改写为原生 Web Component 并在衍生文件头保留版权与许可声明。

## 零依赖改造点

1. 剥离 React 依赖，重写为单文件零依赖原生 Web Component `component/dp-smart-recommendation.js`。
2. 保留核心交互机制、键盘可达性与动效曲线，接入 Studio 统一 `--dp-*` 主题变量。
3. 支持浅/深双主题、`prefers-reduced-motion` + `reduced-motion` 与 `@media (hover: hover) and (pointer: fine)` 悬停隔离，运行时不含硬编码演示数据。
