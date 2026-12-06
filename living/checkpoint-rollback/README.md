# 会话检查点回退（`<dp-checkpoint-bar>`）

## 上游来源与许可

- **上游仓库**：`vercel/ai-elements`（https://github.com/vercel/ai-elements）
- **参考源文件**：`packages/elements/src/checkpoint.tsx`
- **原始版权与许可**：`Copyright 2023 Vercel, Inc.` · **Apache-2.0**
- **核验记录**：2026-12-06 实测上游文件 HTTP 200，许可允许改编与再分发（遵循 Apache-2.0 第 4(b) 条在衍生文件头注明来源与修改说明）。

## 零依赖改造点

1. 剥离 React、Radix Tooltip / Separator、Lucide 图标与 Tailwind CSS，重写为单文件零依赖原生 Web Component `component/dp-checkpoint-bar.js`。
2. 保留上游「时间线分隔条 + 书签节点 + 轻量回退触发器」的骨架，补齐受影响文件数/消息数说明、原地展开的二次确认条（不弹模态框）以及执行回退后的「撤销回退」反悔入口。
3. 全面接入 `--dp-*` 公开主题令牌，支持浅/深双主题、`card / inline` 两种密度形态、`prefers-reduced-motion` + `reduced-motion` 与精确指针 `:hover` 隔离，运行时零硬编码演示数据。
