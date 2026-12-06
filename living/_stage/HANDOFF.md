# 交接：Studio 本机交互组件与设计资料中心（2026-12-06）

你接手的是用户本机的 **Studio（统一交互组件与设计参考工作台）**：零框架 Web Component 组件库、5 栏本地挑样与 AI 交接工作台、统一命令行与 MCP 检索入口，以及关联全局技能。动手前先读 `~/AGENTS.md`。

## 当前系统全貌（5 栏新骨架 + `studio-vault/` 单一家园）

- **本地站点**：`~/Desktop/AI工作资料/Design note/living/index.html`（由 `design-parts build` 自动生成，严禁手改）。通过 `design-parts open` 或 `node server/cli.js serve --port 4180` 打开（默认 `http://127.0.0.1:4180/living/index.html`）。
- **Studio 5 个职责清晰的栏目（先服务作者挑样，再一键复制提示词交给 Agent 改造）**：
  1. **组件（`#/`）**：顶部置顶「AI 阅读工作台 · 13 组件组合样板」实战入口（[showcase/index.html](../showcase/index.html)），下方为 **48 个**可直接交互与调参的上墙项目（47 个零依赖 `<dp-*>` Web Component + 1 个多文件本地工具标本 `compress-images#compressor`），按「AI 交互（20）/ 基础控件（12）/ 反馈与手势（10）/ 视觉与工具（6）」四类组织，全部已按 `--dp-*` 主题令牌统一视觉秩序并完成 48/48 精修文档；另有 6 个工程套件。
  2. **风格（`#/styles`）**：上半区为 **7 套**配色与字体令牌（点色块复制色值、一键「给 AI 用」复制完整视觉提示词）；下半区为 **9 页**真实整页版式样例（8 张暖纸不同页型 + 流体玻璃，配 16:10 真实缩略图、站内预览与「给 AI 用」改造提示词）。另有 17 份无样图文字风格模板保留在底层供 `design-parts studio --type prompt` 检索。
  3. **声音（`#/audio`）**：**16 个**纯 Web Audio 实时合成界面音效（[dp-ui-sounds.js](./dp-ui-sounds.js)）+ **10 条**参考人声（收编在 `Design note/studio-vault/voices/`）。
  4. **原则（`#/learn`）**：左侧为 **8 节**可上手的交互动效与反馈演示；右侧为精选排版拆解笔记与 **NASA 1976 经典视觉规范手册 PDF**（`studio-vault/manuals/`）。
  5. **参考（`#/sites`）**：分为「外部参考站（**92 个**，含 `kamiyd.com`）」与「本机复刻与动态参考（12 个已构建交互复刻/原型 + 12 条动效成片与录屏，全部配真缩略图与一键「给 AI 用」提示词）」。
- **单一资产根目录 `Design note/`**：
  - `living/`：**175 个**标本目录全部具备结构化 `part.json`（含 Phase 2 新增 10 件 AI 交互核心组件与从 `Downloads/书签复刻笔记` 去重收编的 23 个标本）。
  - `studio-vault/`：统一收纳原分散在 `设计工作台`（精选 77 MB 成品）、`音色`、5 个纯视觉组件包与 NASA 手册，零外部散落依赖。
  - `原料/`：原始抓包与个人研究海报墙存档（不混入公共展示墙）。
- **代码与命令行**：
  - `~/Desktop/AI工作资料/AI组件工作流库/components/design-parts-mcp/`（`server/serve.js` 内置只读内存垫片，兼容 Vite `dist/index.html` 的 `/assets/` 路径与 `<base>` 路由归零，并支持 `.pdf` 与 `Range 206`）。
  - 全局 CLI：`~/.local/bin/design-parts`；全局技能：`~/.agents/skills/design-parts/SKILL.md`。

## 仓库与验证基线

- **Git 仓库**：`design-parts-mcp`，分支 `design-parts-search-ranking`，均在本地提交、**未推送远程**。
  - **严禁触碰或提交**：工作区原有的未提交改动 `AGENT_USAGE.md` 与 `package.json`。
- **验证命令**：
  - 重建站点：`DESIGN_PARTS_LOG=off ~/.local/bin/design-parts build`
  - 组件全量自动质检（含真实 Chrome CDP 渲染与陌生主题注入验证）：`npm run audit:components -- --render`（基线 **48/48 + showcase 通过**）
  - 端到端测试：`DESIGN_NOTES_PATH="$HOME/Desktop/AI工作资料/Design note" npm test`（双数据路径全绿）
  - 检索评测：`DESIGN_PARTS_LOG=off DESIGN_NOTES_PATH="$HOME/Desktop/AI工作资料/Design note" node scripts/eval-search.mjs`（调参组 **≥22/23**、对照组 **≥13/15**、真实记录组 **≥27/28**）

## 已知未验证边界

- **Web Audio 实体扬声器听感**：16 个合成音效与组合样板/原则页触发的声音已确认零报错运行，仍需用户在实体扬声器上亲耳校准音量与质感。
- **系统级减弱动态效果**：目前主要通过组件属性与页面开关验证，尚未在 macOS 辅助功能全局开启「减弱动态效果」做整站回归。
