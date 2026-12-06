# 深度研究双栏联动（`<dp-deep-research-progress>`）

## 参考来源与实现说明

- **参考来源**：`affectui.com`（https://www.affectui.com/components/deep-research-progress）公开展示形态与交互规范。
- **实现边界**：未复制任何闭源源码；仅基于官网向访客公开的交互预览与无障碍说明，零依赖从零独立编写原生 Web Component `component/dp-deep-research-progress.js`。

## 核心特性

1. 接入 Studio 统一 `--dp-*` 主题变量，支持外部主题无缝换肤与浅/深双模式。
2. 兼顾桌面交互与窄屏移动视口自适应（366px 零横向溢出）。
3. 完整支持 `prefers-reduced-motion` 与 `reduced-motion` 减弱动效，运行时不含硬编码演示业务数据。
