# 改动对比预览（`<dp-diff-preview>`）

## 上游来源与许可

- **上游仓库**：`deeplethe/solid-glass`（https://github.com/deeplethe/solid-glass）
- **参考源文件**：`src/components/ui/diff-view.tsx`
- **原始版权与许可**：`deeplethe/solid-glass contributors` · **MIT**
- **核验记录**：2026-12-06 实测上游文件 HTTP 200，MIT 许可允许自由改编与再分发（衍生文件头保留原出处与 MIT 许可声明）。

## 零依赖改造点

1. 剥离 React、Tailwind CSS 与自定义玻璃面板类，重写为单文件零依赖原生 Web Component `component/dp-diff-preview.js`。
2. 保留上游按 hunk 计数剔除文件头（避免把正文里的 `+++ ` / `--- ` 误当头部）与兼容简写 `@@` 块的解析逻辑，并在此基础上新增统一视图 / 并排视图切换、逐块接受与拒绝决策（带可撤销回执）及行号展示。
3. 使用 CSS 容器查询与内部横向滚动保护窄屏布局：366px 窄屏下并排模式自动回落为单列堆栈，确保 0 宿主溢出；全面接入 `--dp-*` 公开主题令牌与浅/深双主题，运行时零硬编码演示数据。
