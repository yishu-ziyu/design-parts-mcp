# 追问建议与消息反馈条（`<dp-prompt-suggestions>`）

## 上游来源与许可

- **上游仓库 1**：`ibelick/prompt-kit`（https://github.com/ibelick/prompt-kit）
  - 参考源文件：`components/prompt-kit/prompt-suggestion.tsx` 与 `components/prompt-kit/feedback-bar.tsx`
  - 许可：**MIT**
- **上游仓库 2**：`kvnkld/aicss`（https://github.com/kvnkld/aicss）
  - 参考源文件：`packages/react/src/message-actions/MessageActions.tsx`
  - 许可：**MIT**
- **核验记录**：2026-12-06 实测三个上游文件均 HTTP 200，MIT 许可允许自由改编与再分发（衍生文件头保留出处与 MIT 许可声明）。

## 零依赖改造点

1. 剥离 React、Lucide 图标与 Tailwind CSS，整合为单文件零依赖原生 Web Component `component/dp-prompt-suggestions.js`。
2. 把 AI 回答底部的「追问胶囊行」与「复制 / 重试 / 赞踩操作栏」收纳为统一组件；点「复制」原地切 1.4 秒已复制确认态，点「踩」原地展开轻量原因标签条，不弹模态窗打断阅读。
3. 支持 `wrap`（自动换行）与 `scroll`（单行横向滚动）两种胶囊排布，全面接入 `--dp-*` 公开主题令牌与浅/深双主题，运行时零硬编码演示追问词。
