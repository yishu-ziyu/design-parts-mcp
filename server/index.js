#!/usr/bin/env node
// design-parts-mcp — 本地 stdio MCP server，把设计零件库与 Studio 创作资产暴露成工具。
// 数据源：仓库自身 living/ 为全部可复用组件唯一真源；本机存在 Design note 时自动挂载补充素材。
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { resolveRoot, search, getPart, getSource, DEFAULT_LIMIT, PROBLEM_GROUPS } from "./library.js";
import { searchStudio, getStudioAsset, STUDIO_TYPES } from "./studio-assets.js";

const VERSION = "0.1.0";

const warn = (msg) => console.error(`[design-parts-mcp] warning: ${msg}`);

const TOOLS = [
  {
    name: "search_parts",
    description:
      "Visual-technique & UI-parts library with tested parameters. Call before building visual effects or UI pieces. English or Chinese. " +
      "检索设计零件库：发明表（每篇活笔记是什么、什么时候用）+ 零件表（要做哪一块 UI，打开哪一页哪一处）+ 各笔记页尾「可拆」锚点 + 已整理零件的机制和适用场景 + 各笔记 README。" +
      'query 为空字符串时返回全量发明表（传 readyOnly=true 时返回全部已封装独立单文件组件的现役件）。排序先比整词命中了几个词，再比覆盖度，再比分数（少见的词、笔记名、已封装独立组件与已验收的零件靠前）；同一篇最多连占两条；默认回前 8 条。' +
      `每条含 type、note、anchor、path、description、matched、status（已验收 / 可参考 / 复刻）、ready（是否已封装独立组件）、problemGroup（${PROBLEM_GROUPS.map((g) => g.id).join(" / ")}）、coverage（覆盖了查询的几成，0–1）、fragmentOnly（只靠二字片段沾上，可信度低）。unmatched 列出整库都没命中的词。references 附上最多 3 个相关参考站（外部网站，需要细看时再打开网址）。` +
      '示例 query："镜头"、"工具栏"、"tooltip"、"批量选择"、"手风琴"、"die-cut"。中英文都可。',
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "检索词（关键词或一句话，中英文均可）；传空字符串返回全量发明表（配合 readyOnly 返回全部已封装现役组件）",
        },
        limit: { type: "integer", minimum: 1, description: `最多返回几条，默认 ${DEFAULT_LIMIT}` },
        status: {
          type: "array",
          items: { type: "string", enum: ["已验收", "可参考", "复刻"] },
          description: "只留这些成熟度，如 [\"已验收\", \"可参考\"]；不传则不过滤",
        },
        readyOnly: {
          type: "boolean",
          description: "为 true 时只返回已封装独立单文件组件的现役件（适合优先找可直接复用的成品部件）",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "get_part",
    description:
      "取一个设计零件的完整说明。id 传零件锚点（如 \"bento#chart\"、\"spine#dot\"、\"triage#toolbar\"）或笔记名（如 \"bento\"）。" +
      "锚点形式返回：所在笔记、机制说明、参数、该笔记 index.html 的绝对路径；已整理的零件还会返回可改的代码片段、适用和不适用的情况、需要替换的部分和关键帧图片。" +
      "笔记名形式返回：笔记摘要、全部可拆锚点列表、零件表条目。",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: '零件锚点（"note#anchor"，如 "spine#dot"）或笔记名（"bento"）',
        },
      },
      required: ["id"],
    },
  },
  {
    name: "get_source",
    description:
      "取某篇设计笔记的来源信息：README.md 全文（来源 URL、原版机制逐条记录、可学/不学/启示）、提取出的来源 URL 列表。用于查看零件学自哪个原版作品及其机制考据。",
    inputSchema: {
      type: "object",
      properties: {
        name: {
          type: "string",
          description: '笔记目录名，如 "bento"、"triage"、"spine"',
        },
      },
      required: ["name"],
    },
  },
  {
    name: "report_used",
    description:
      "零件真的用进了代码时调用一次，记下用了哪个（只写本机调用记录，用来判断哪些零件有用、哪些该删）。只是看过、没采用的不要调用。",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: '用到的零件，"note#anchor" 或笔记名' },
        note: { type: "string", description: "可选：用在哪、改了什么，一句话" },
      },
      required: ["id"],
    },
  },
  {
    name: "search_studio",
    description:
      "统一检索本地 Studio 创作资产：交互文章（essay）、配色与字体令牌（token）、网页作品与动效成片（work）、本地音效与参考音色（audio）、实战前端套件（kit）、排版与界面拆解笔记（note）；风格提示词模板（prompt）默认移出检索池以减少噪音，仅在显式传 type=\"prompt\" 时返回。" +
      "不传 query 或传空字符串时返回资产总览与各类数量（每条附 publicSafe 公开边界标记）；配合 get_studio_asset 取完整文章信息、CSS 变量、套件手册、音频路径、笔记正文或提示词。",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "检索词（中英文均可，如「暖纸」「流式 markdown」「上秋子」「排版」「拍立得」）；传空字符串返回资产总览",
        },
        type: {
          type: "string",
          enum: STUDIO_TYPES,
          description: `按单一资产类型过滤：${STUDIO_TYPES.join(" / ")}；不传则跨全部类型检索`,
        },
        limit: { type: "integer", minimum: 1, description: "最多返回条数，默认 10" },
      },
      required: ["query"],
    },
  },
  {
    name: "get_studio_asset",
    description:
      "按 id 取出单条 Studio 创作资产的完整可用内容：token 返回色卡与 CSS 变量；kit 返回入口路径与完整 AGENT_USAGE 指南；audio/work 返回绝对路径与本机预览地址；note/prompt 返回完整正文与提示词。",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: '资产 ID（如 "token:warm-paper-desktop"、"kit:web-streaming-markdown-ui"、"note:cjk_typography"）',
        },
      },
      required: ["id"],
    },
  },
];

function textResult(data) {
  return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
}

function errorResult(message) {
  return { content: [{ type: "text", text: message }], isError: true };
}

function resolve() {
  try {
    return { ok: true, resolved: resolveRoot() };
  } catch (e) {
    return { ok: false, message: e.message };
  }
}

// 调用记录只写本机，用来判断 Agent 是否真的在用、用了什么（npm run usage）。
// DESIGN_PARTS_LOG 可改路径，设为 off 关闭。写失败不影响工具调用。
const LOG_PATH =
  process.env.DESIGN_PARTS_LOG ?? path.join(os.homedir(), ".local", "state", "design-parts", "calls.jsonl");
const SESSION = randomUUID();

function logCall(tool, args, ms, result) {
  if (LOG_PATH === "off") return;
  try {
    fs.mkdirSync(path.dirname(LOG_PATH), { recursive: true });
    fs.appendFileSync(
      LOG_PATH,
      JSON.stringify({
        ts: new Date().toISOString(),
        session: SESSION,
        client: server.getClientVersion()?.name ?? "unknown",
        project: path.basename(process.cwd()),
        tool,
        args,
        ms: Math.round(ms),
        ...result,
      }) + "\n"
    );
  } catch (e) {
    warn(`调用记录写入失败: ${e.message}`);
  }
}

const server = new Server(
  { name: "design-parts-mcp", version: VERSION },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  const r = resolve();
  if (!r.ok) return errorResult(r.message);
  const t0 = performance.now();
  try {
    switch (name) {
      case "search_parts": {
        const res = search(r.resolved, args?.query ?? "", warn, {
          limit: args?.limit,
          status: args?.status,
          readyOnly: Boolean(args?.readyOnly),
        });
        logCall(name, args, performance.now() - t0, {
          total: res.total,
          unmatched: res.unmatched,
          top: res.results.slice(0, 5).map((e) => (e.anchor ? `${e.note}#${e.anchor}` : e.note)),
        });
        return textResult(res);
      }
      case "get_part": {
        if (!args?.id) return errorResult("缺少参数 id，如 \"spine#dot\" 或 \"bento\"");
        const res = getPart(r.resolved, args.id, warn);
        if (res.error) {
          logCall(name, args, performance.now() - t0, { error: true });
          return errorResult(res.error);
        }
        const { framePaths = [], ...fields } = res;
        const result = textResult(fields);
        for (const f of framePaths) {
          result.content.push({ type: "image", data: fs.readFileSync(f).toString("base64"), mimeType: "image/jpeg" });
        }
        logCall(name, args, performance.now() - t0, { frames: framePaths.length, hasCode: Boolean(fields.code) });
        return result;
      }
      case "get_source": {
        if (!args?.name) return errorResult("缺少参数 name，如 \"bento\"");
        const res = getSource(r.resolved, args.name, warn);
        logCall(name, args, performance.now() - t0, { error: Boolean(res.error) });
        return res.error ? errorResult(res.error) : textResult(res);
      }
      case "report_used": {
        if (!args?.id) return errorResult('缺少参数 id，如 "spine#dot"');
        logCall(name, args, performance.now() - t0, {});
        return textResult({ ok: true, id: args.id });
      }
      case "search_studio": {
        const res = searchStudio(r.resolved, args?.query ?? "", { type: args?.type, limit: args?.limit });
        logCall(name, args, performance.now() - t0, {
          total: res.total,
          top: res.results.slice(0, 5).map((x) => x.id),
        });
        return textResult(res);
      }
      case "get_studio_asset": {
        if (!args?.id) return errorResult('缺少参数 id，如 "token:warm-paper-desktop"');
        const res = getStudioAsset(r.resolved, args.id);
        logCall(name, args, performance.now() - t0, { error: Boolean(res.error), type: res.type });
        return res.error ? errorResult(JSON.stringify(res, null, 2)) : textResult(res);
      }
      default:
        return errorResult(`未知工具 "${name}"。可用：search_parts, get_part, get_source, report_used, search_studio, get_studio_asset`);
    }
  } catch (e) {
    return errorResult(`工具 ${name} 执行失败: ${e.message}`);
  }
});

const resolvedInfo = resolve();
console.error(
  `[design-parts-mcp] v${VERSION} 数据源: ${resolvedInfo.ok ? resolvedInfo.resolved.root : "未找到（工具调用时报错）"}`
);

await server.connect(new StdioServerTransport());
