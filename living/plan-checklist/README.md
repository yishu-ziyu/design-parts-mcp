# 执行计划卡（`<dp-plan-card>`）

## 上游来源与许可

- **上游仓库**：`vercel/ai-elements`（https://github.com/vercel/ai-elements）
- **参考源文件**：`packages/elements/src/plan.tsx`
- **原始版权与许可**：`Copyright 2023 Vercel, Inc.` · **Apache-2.0**
- **核验记录**：2026-12-06 实测上游文件 HTTP 200，许可允许改编与再分发（遵循 Apache-2.0 第 4(b) 条在衍生文件头注明来源与修改说明）。

## 零依赖改造点

1. 剥离 React、Radix Collapsible、shadcn Card/Button 与 Tailwind CSS，重写为单文件零依赖原生 Web Component `component/dp-plan-card.js`。
2. 保留上游「可折叠计划卡 + 生成中微光提示（`streaming`）」骨架，扩展进度条与计数、四态步骤（待办 / 进行中 / 完成 / 跳过）、点击展开步骤详情，以及执行前按项跳过或恢复的交互。
3. 全面接入 `--dp-*` 公开主题令牌，支持浅/深双主题、`prefers-reduced-motion` + `reduced-motion` 与 `@media (hover: hover) and (pointer: fine)` 悬停隔离，运行时零硬编码演示数据。
