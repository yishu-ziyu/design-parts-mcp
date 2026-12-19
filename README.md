# design-parts-mcp

把一个「设计零件库」暴露成本地 stdio MCP server：AI 编码工具（Claude Desktop / Cursor / Codex / Trae 等）可以直接检索并取用可打开、可复刻的交互与动效零件。库里每篇笔记是一个自包含的 `index.html` 活笔记——零件能学能搬，先打开看它正在转的样子。

仓库根目录 `living/` 直接存放全部 122 个可复用 Studio 组件（跨 109 个带 `part.json` 的组件目录）、共用舞台脚本、旗舰样板与交互文章，下载后开箱即用，无需维护额外快照。如果你的本地还有大型研究笔记或音视频素材目录，可通过 `DESIGN_NOTES_PATH` 作为只读补充源挂接（设 `DESIGN_NOTES_PATH=none` 可强制纯独立仓库模式）。

日常不走 MCP 时，可直接用本机命令行入口 `design-parts`（`search` / `get` / `source` / `studio` / `asset` / `refs` / `used` / `build` / `open` / `serve`），与 MCP server 共用同一套检索代码。

## 本地源码分发预览

另有经过筛选的源码分发目录，目前包含跟手阅读面板和轻按反馈按钮。网站、Registry 和 Agent Skill 使用同一份构建结果，不需要先配置 MCP 才能获取这两件零件。

```sh
npm run build:distribution
npm run preview:distribution
```

预览默认运行在本机 `http://127.0.0.1:4179`，尚未公开部署。构建可以使用仓库内的分发快照，不依赖原设计资料目录。新增零件、来源审核、安装保护与验收步骤见 [AGENT_USAGE.md](AGENT_USAGE.md)；正式选择清单在 `.devin/distribution.json`，不通过 `sync` 批量导出研究资料。

## 零件库网站与参考站

- `design-parts build`：把 `living/INDEX.md`、各组件 `part.json` 和可选的 `原料/参考站/sites.json` 生成成一页卡片墙 `living/index.html`（单文件，自动忽略不入 Git）。模板在 `gallery/`，生成代码在 `server/gallery.js`。
- `design-parts open` / `serve`：起本机服务（默认端口 4180，首次运行自动生成 `living/index.html`）并打开 Studio 网页。
- `design-parts refs <词>`：查参考站目录。`search_parts` 的结果也会带上最多 3 个相关参考站（`references`）。

## 六个 MCP 工具

| 工具 | 入参 | 返回 |
|------|------|------|
| `search_parts` | `query`（必填）；`limit`（默认 8）；`status`（如 `["已验收","可参考"]`）；`readyOnly` | 先比整词命中几个词、再比非泛词覆盖度、再比分数；每条含 `type` / `note` / `anchor` / `path` / `description` / `matched` / `status`（已验收 / 可参考 / 复刻）/ `ready` / `coverage`（0–1）/ `fragmentOnly`；`unmatched` 列出整库都没命中的词 |
| `get_part` | `id`（必填，如 `"bento#chart"`、`"spine#dot"` 或笔记名 `"bento"`） | 所在笔记、锚点的「可拆」说明、提取出的关键参数（时长/缓动/尺寸/频率）、该笔记 `index.html` 的绝对路径（直接打开细读源码）；笔记名形式返回全部可拆锚点列表 |
| `get_source` | `name`（必填，如 `"bento"`） | 该笔记 README 全文（来源 URL、原版机制逐条记录、可学/不学/启示）+ 提取出的来源 URL 列表 |
| `report_used` | `id`（必填）；`note`（可选） | 零件真的用进代码时记一笔，只写本机调用记录；`npm run usage` 会列出采用次数和「取过没采用」的零件 |
| `search_studio` | `query`（必填）；`type`（可选）；`limit`（默认 10） | 统一检索 Studio 创作资产（essay / token / work / audio / kit / note；`prompt` 默认排除，需显式指定） |
| `get_studio_asset` | `id`（必填，如 `"token:warm-paper-desktop"`） | 返回单条 Studio 资产的 CSS 变量、使用指南、音频/作品路径或正文 |

## 接入

### Claude Desktop

`claude_desktop_config.json`（菜单 → Settings → Developer → Edit Config）：

```json
{
  "mcpServers": {
    "design-parts": {
      "command": "npx",
      "args": ["-y", "github:yishu-ziyu/design-parts-mcp"],
      "env": {
        "DESIGN_NOTES_PATH": "/path/to/your/design-notes"
      }
    }
  }
}
```

### Cursor / Codex / 其它 MCP 客户端

`mcp.json`：

```json
{
  "mcpServers": {
    "design-parts": {
      "command": "npx",
      "args": ["-y", "github:yishu-ziyu/design-parts-mcp"],
      "env": {
        "DESIGN_NOTES_PATH": "/path/to/your/design-notes"
      }
    }
  }
}
```

本地 clone 运行时把 `args` 换成：`["node", "/path/to/design-parts-mcp/server/index.js"]`。

### DESIGN_NOTES_PATH（可选）

- **未设置**：默认直接读取仓库自带 `living/`（全部 122 个组件开箱即用）；如果本机存在 `~/Desktop/AI工作资料/Design note`，自动按只读方式挂接补充笔记与媒体素材。
- **设为 `none` / `off`**：强制纯独立仓库模式，不读取任何外部本机目录。
- **设为自定义路径**：按只读方式挂接该目录下的历史笔记与参考站。

## 用自己的库

库结构约定：

```
design-notes/
  living/
    INDEX.md          # 检索入口：## 发明 表 + ## 零件 表
    <name>/
      index.html      # 自包含活笔记；页尾可有 <h3>可拆</h3> + <dl>（#anchor → 参数说明）
      README.md       # 可选：来源 URL、机制记录、可学/不学
```

INDEX.md 表格行里的链接指向 `living/<name>/index.html#anchor`；死链行会被自动剔除并打 stderr 警告，不会挡住其余检索。

## 贡献与质检

新增或修改组件直接编辑仓库内 `living/<slug>/` 并登记到 `living/INDEX.md` 与 `scripts/audit-components.mjs`，提 PR 前跑完：

1. `design-parts build`（生成并核验 `living/index.html`）；
2. `npm run audit:components`（122 个组件静态检查，加 `--render` 跑 Chrome CDP 双主题双视口实测）；
3. `npm test` 全绿（真实 stdio 协议测试，独立仓库模式与本机联合模式各跑一遍）；
4. 确认新增文本中不含本地绝对路径、个人姓名或私有仓库名。

## 使用纪律

零件可以学、可以搬进你自己的实现，但：

- **不要原样照抄他人 UI**。零件是「机制 + 参数」，不是成品皮：文案、品牌、配色、内容换成你自己的。
- **不要冒用来源作品**。每个零件的 README 记录了来源 URL 与机制考据，引用时注明出处；来源作者的风格签名（logo、签名图、专有插画）一律不抄。
- 产品落地时**先打开活笔记看它正在转的样子**，再决定要不要这一块——截图只看得到三分之一。
