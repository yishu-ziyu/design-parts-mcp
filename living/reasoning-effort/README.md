# 推理强度与模型切换（`<dp-reasoning-picker>`）

## 上游来源与许可

- **上游仓库 1**：`kvnkld/aicss`（https://github.com/kvnkld/aicss）
  - 参考源文件：`packages/react/src/reasoning-effort/ReasoningEffort.tsx`
  - 许可：**MIT**
- **上游仓库 2**：`vercel/ai-elements`（https://github.com/vercel/ai-elements）
  - 参考源文件：`packages/elements/src/model-selector.tsx`
  - 原始版权与许可：`Copyright 2023 Vercel, Inc.` · **Apache-2.0**
- **核验记录**：2026-12-06 实测两个上游文件均 HTTP 200，许可允许改编与再分发（衍生文件头保留双上游版权与许可说明）。

## 零依赖改造点

1. 剥离 React、Command/Dialog 弹层与 Tailwind CSS，合并为单文件零依赖原生 Web Component `component/dp-reasoning-picker.js`。
2. 保留紧凑入口按钮 + 锚定浮层的交互结构，整合模型列表切换与「快速 / 标准 / 深度」三档推理强度分段调节，附简洁速度与适用提示；支持 `ArrowUp / ArrowDown`、`Enter`、`Escape` 关闭并自动将焦点返还原按钮。
3. 提供 `pill`（紧凑胶囊 + 浮层）与 `bar`（内联工具条）两种展示形态，全面接入 `--dp-*` 公开主题令牌与浅/深双主题，运行时零硬编码演示模型列表。
