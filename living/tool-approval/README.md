# 工具审批确认卡（`<dp-tool-approval>`）

## 上游来源与许可

- **上游仓库**：`vercel/ai-elements`（https://github.com/vercel/ai-elements）
- **参考源文件**：`packages/elements/src/confirmation.tsx`
- **原始版权与许可**：`Copyright 2023 Vercel, Inc.` · **Apache-2.0**
- **核验记录**：2026-12-06 实测上游文件 HTTP 200，许可允许改编与再分发（遵循 Apache-2.0 第 4(b) 条在衍生文件头注明来源与修改说明）。

## 零依赖改造点

1. 剥离 React、Radix / shadcn Alert & Button 与 Tailwind CSS，重写为单文件零依赖原生 Web Component `component/dp-tool-approval.js`。
2. 保留上游 `approval-requested → approved / rejected` 状态机语义，补齐风险分级（读取 / 修改 / 高危）、参数摘要折叠区、三态决策按钮（拒绝 / 仅本次允许 / 允许）、焦点内快捷键（`Y` / `O` / `N`）与可撤销的结果回执态。
3. 接入 Studio 统一 `--dp-*` 公开主题令牌，支持浅/深双主题、`prefers-reduced-motion` + `reduced-motion` 与 `@media (hover: hover) and (pointer: fine)` 悬停隔离，运行时不含硬编码演示业务数据。
